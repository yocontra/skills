# UI review rules

Read this when a change adds or edits web or app UI: markup, components, styles, or UI
strings. The project's own design system and written rules win over anything here. Report a
rule only when the changed UI breaks it, and give the exact element to delete, move, or
replace. Most are `Quality` or `Nit`; lost data, layout shift, and a control that does not work
are `Bug`. Game HUDs and menus follow `/game:visuals` instead.

Adapted from [@gwevans6's list](https://x.com/gwevans6/status/2135441238375489556) of the
corrections they repeat most on AI-generated UI.

## Contents

- Text
- Less UI
- Layout
- Behavior
- Consistency

## Text

- Delete text the user can act without. State each fact once per page.
- An input needs one visible label. Add text under it only for an error or a format the user
  cannot guess. Put other secondary help in a tooltip, but never an instruction the user needs
  to finish the task.
- Use customers' words, with one term per concept on every surface. No codebase names.
- Name the exact action on a button: "Create project", not "Submit".
- Write literal copy: no slogans, cute headings, or "X, not Y" phrasing.
- No eyebrow labels, "01" / "02" numbering, or all caps, and no text joined with `·` or `|`.
  Use layout to separate items.

## Less UI

- Remove counts, timestamps, KPI tiles, and share bars that the user cannot act on.
- Use few borders, never nested, and no colored left border as an accent.
- Use a badge only for an exception the user must notice, and color only for meaning.
- No glows, decorative gradients, pulsing dots, or decorative icons such as sparkles.
- Hide a section that does not apply. Show an empty state with an action only when the user
  can add the missing data.

## Layout

- Put related items close together, with larger gaps between groups, and put each control
  beside what it changes.
- Give each view one dominant element and one filled primary button.
- Keep the main content above the fold on a 14-inch laptop, and check narrow widths.
- Use the shared page container and its full width before wrapping or truncating.
- Align items exactly, and give sibling controls the same size.
- Reserve space for loading, hover, and selected states so that nothing shifts. Do not change
  font weight on selection.

## Behavior

- If a row opens something, make the full row clickable, with a cue that shows before hover.
- Show a summary first, and cap long lists with "Show more".
- Use one skeleton that matches the final layout. Do not chain skeletons or flash an empty
  state while data loads.
- Never nest modals.
- Keep tabs and filters in the URL so that a view can be shared and survives a refresh.

## Consistency

- Reuse the existing component, and apply the change to sibling pages that share the pattern.
- Use monospace only for literal machine text such as code, commands, and IDs.
- Use logos for brands and integrations where the project has them, with accessible names.
- Always show isolated points in a chart; a line alone hides them.
- When UI is removed, remove the state, endpoints, and styles that only it used.
