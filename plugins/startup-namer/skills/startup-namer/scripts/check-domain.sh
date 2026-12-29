#!/usr/bin/env bash
# Check domain availability via RDAP (ICANN's replacement for WHOIS)
# Usage: check-domain.sh <domain>
# Returns: JSON with availability status and registrar info

set -euo pipefail

DOMAIN="${1:?Usage: check-domain.sh <domain>}"

# Normalize domain to lowercase
DOMAIN=$(echo "$DOMAIN" | tr '[:upper:]' '[:lower:]')

check_rdap() {
  local domain="$1"
  local tld="${domain##*.}"

  # RDAP bootstrap: resolve the correct RDAP server for this TLD (cache dns.json for 24h)
  local cache_file="${TMPDIR:-/tmp}/startup-namer-rdap-dns.json"
  local needs_refresh=0
  if [[ ! -s "$cache_file" ]]; then
    needs_refresh=1
  else
    local mtime now
    mtime=$(stat -c %Y "$cache_file" 2>/dev/null || stat -f %m "$cache_file" 2>/dev/null || echo 0)
    now=$(date +%s)
    if (( now - mtime >= 86400 )); then
      needs_refresh=1
    fi
  fi
  if (( needs_refresh )); then
    local cache_tmp="${cache_file}.tmp.$$"
    if curl -sf -m 15 "https://data.iana.org/rdap/dns.json" -o "$cache_tmp" 2>/dev/null && [[ -s "$cache_tmp" ]]; then
      mv -f "$cache_tmp" "$cache_file"
    else
      rm -f "$cache_tmp"
    fi
  fi
  local rdap_base="https://rdap.org"
  if [[ -s "$cache_file" ]]; then
    rdap_base=$(python3 -c "
import sys, json
with open(sys.argv[1]) as f:
    data = json.load(f)
tld = sys.argv[2]
for entry in data.get('services', []):
    tlds, urls = entry
    if tld in tlds:
        print(urls[0].rstrip('/'))
        sys.exit(0)
print('https://rdap.org')
" "$cache_file" "$tld" 2>/dev/null || echo "https://rdap.org")
  fi

  local url="${rdap_base}/domain/${domain}"
  local http_code answered_by

  # Fetch RDAP response
  read -r http_code answered_by < <(curl -s -m 15 -L -o "$RDAP_TMP" -w "%{http_code} %{url_effective}\n" "$url" 2>/dev/null || true) || true
  http_code="${http_code:-000}"

  # rdap.org redirects to the registry. A 404 from rdap.org itself means the TLD
  # has no RDAP server, which says nothing about the domain.
  if [[ "$http_code" == "404" && "$answered_by" == https://rdap.org/* ]]; then
    echo "{\"domain\": \"$domain\", \"available\": \"unknown\", \"status\": \"no_rdap_server_for_tld\", \"registrar\": null, \"expiry\": null}"
  elif [[ "$http_code" == "404" ]]; then
    echo "{\"domain\": \"$domain\", \"available\": \"likely\", \"status\": \"no_rdap_record\", \"registrar\": null, \"expiry\": null}"
  elif [[ "$http_code" == "200" ]]; then
    python3 -c "
import json, sys
domain = sys.argv[1]
try:
    data = json.load(open(sys.argv[2]))
    status = data.get('status', [])
    registrar = None
    for e in data.get('entities', []):
        if 'registrar' in e.get('roles', []):
            vcard = e.get('vcardArray', [None, []])[1]
            for item in vcard:
                if item[0] == 'fn':
                    registrar = item[3]
                    break
    expiry = None
    for ev in data.get('events', []):
        if ev.get('eventAction') == 'expiration':
            expiry = ev.get('eventDate')
    available = 'no'
    if 'inactive' in status or 'pendingDelete' in status:
        available = 'expiring'
    print(json.dumps({
        'domain': domain,
        'available': available,
        'status': ', '.join(status) if status else 'registered',
        'registrar': registrar,
        'expiry': expiry
    }))
except Exception as ex:
    print(json.dumps({'domain': domain, 'available': 'unknown', 'status': str(ex), 'registrar': None, 'expiry': None}))
" "$domain" "$RDAP_TMP" 2>/dev/null
  else
    echo "{\"domain\": \"$domain\", \"available\": \"unknown\", \"status\": \"http_$http_code\", \"registrar\": null, \"expiry\": null}"
  fi
}

RDAP_TMP=$(mktemp)
trap 'rm -f "$RDAP_TMP"' EXIT
check_rdap "$DOMAIN"
