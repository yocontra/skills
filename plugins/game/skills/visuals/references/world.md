# Places and props

Detail is believable when it has a reason. Before adding any, answer: how was this made,
what holds it up, who uses it, and what have weather and hands done to it since?

## Find the real fault

Start with the thing the player will disbelieve first. View it from the play camera and
from a raking side angle, then in flat gray under the same light. If it is wrong in gray,
no texture will save it. If gray is right, look at the material; if both are right, look
at the light. From a screenshot alone, say what you see and what you would check, and do
not invent measurements.

Find where the asset is made, the generator, source file, or instance data, so that
the next export does not wipe out the fix. Prove the change on one sample before it
spreads to the set.

## Shape

- Spend geometry where it changes the silhouette, blocks a view, or touches something.
  Put the rest in normals and texture. More triangles are not a goal.
- Give things thickness and an inside: window reveals, roof edges, the underside of an
  arch, the back of an awning. Step sideways; near parts should slide across far ones.
- Everything rests on, hangs from, or joins something. Decide what supports each part and
  check contact in code as well as by eye, because a render hides small gaps. A bounding
  box test only says "probably touching" for tilted or curved parts. For procedural trim
  and coplanar details, prevent Z-fighting by staggering perpendicular piece thickness or
  height by `2–4 mm`, keeping intersecting members inset from walls, and offsetting flat
  decals or signs at least `15–25 mm` from the backing surface.
- Bevel edges to suit the material and the size of the thing. Cut stone, planed timber,
  and rolled steel do not share one radius.
- Vary by purpose. A bakery and a warehouse differ because of what they do, not because
  one was scaled 8 percent. Keep shared materials and building habits so that the street
  still belongs together.
- Keep the player's path clear and the collision smooth, even where the visible surface
  is rough.
- **Design a landmark at the size the camera shows.** Do not shrink a tall building to fit
  the frame, because its doors shrink too. Build a lower, wider one with openings taller than
  the hero, or ease the camera toward it.
- **One group of props names a place,** such as nets on a pier. Put the group beside the
  path and leave quiet ground between groups; evenly spread clutter says nothing. Show a
  place's state, such as abandoned, in its silhouette.
- **Lived-in 3-tier set dressing:** for realistic interiors and props, pair primary
  furniture with functional clutter (cables, outlets, vents, switches, mugs, trays) and
  micro wear (edge scuffs, dust, contact shadows) — see
  [photorealism](photorealism.md).

## Near to far

Keep the skyline and big color shapes at every distance, openings in the middle, small
parts up close. When something pops, first find out what popped: streaming, culling
bounds, an LOD swap, a mip, or a shadow. Raising every draw distance hides the cause and
spends the frame budget.

Finish in the running game: same camera before and after, a walk past at play speed, and
the frame cost of what you added. Report the change, its cost, and what is still wrong.
