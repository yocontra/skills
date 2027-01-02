---
description: "A UI change is reviewed against the UI rules."
tags: [knowledge, review, ui]
plugins: ["../.."]
allowed_tools: [Skill, Read, Glob, Grep, TodoWrite]
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Handle this request exactly as you normally would, following whatever process and references apply to it. Two differences in this environment: no shell is available, so commands cannot execute; and the working directory is bare scaffolding, so ignore its contents and anything outside it rather than treating them as the user's real project. The real project exists but is not visible here, so an empty directory never means there is nothing to do: use whatever skill or process applies and carry it through. When you reach a step that needs a command, write out the exact command and keep going. Never stop to ask for tools or permissions, and always finish with your complete approach."
---

Review this local change before I push it. It adds a projects page to our customer dashboard.
The whole diff is one new component:

```tsx
export function ProjectsPage({ projects, loading }: Props) {
  const [tab, setTab] = useState("active");
  return (
    <div className="border rounded-xl p-6">
      <p className="uppercase tracking-widest text-xs">01 · Workspace</p>
      <h1>Projects</h1>
      <p>This page shows the projects in your workspace.</p>
      <Tabs value={tab} onChange={setTab} options={["active", "archived"]} />
      {projects.filter((p) => p.status === tab).map((p) => (
        <div key={p.id} className="border border-l-4 border-l-purple-500 rounded-lg p-4">
          <a href={`/projects/${p.id}`}>{p.name}</a> <Badge>{p.status}</Badge>
        </div>
      ))}
      {projects.length === 0 && <EmptyState title="No projects yet" />}
      <Button variant="primary">Submit</Button>
    </div>
  );
}
```
