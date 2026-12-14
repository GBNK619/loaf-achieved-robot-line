# Strategy

Charm first: the picture is built around two big, thumbnail-readable shapes —
the tiny robot's hopeful face and the oversized, sagging sourdough it hoists
overhead. One eye squints with pride while the other stays wide and hopeful,
so the emotion reads before any detail does.

The joke lands through contrast: the robot treats the loaf like a trophy,
while the loaf leans, droops over the board's edge, and threatens to slide
off. Flour is the punchline's evidence — dusted over the robot's head, face,
apron, and shoulders, hanging in soft clouds around the board, spilled from a
tipped sack, and scattered across the counter.

The warm cream-to-peach kitchen, window glow, hanging lamp, muted shelf jars,
wooden counter, rolling pin, and wheat keep the scene inviting without
competing with the centre. A small wooden caption plate sits at the bottom as
a secondary beat, drawn with a tiny built-in bitmap font.

Everything is deterministic procedural drawing into a 1024x1024 pixel buffer
with a hand-written PNG encoder (seeded randomness only, no dependencies),
staying inside the gate limits of at most 1024x1024 and at most 1 MiB, with a
read-back validation of the PNG signature and byte length at the end.
