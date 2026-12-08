# Site videos: where to put each clip

Background videos are **muted, looping and silent**, like moving photographs.
Drop a correctly named file here and restart `pnpm dev`, or redeploy. Until a
clip exists, the section shows its still photo, so nothing breaks.

| File | Where it plays | Suggested footage |
|---|---|---|
| `hero.mp4` | Inside the airplane window at the top of the home page (and full screen as it expands) | Aerial: drone over Sigiriya, the south coast, tea country |
| `experiences/safaris.mp4` | Experiences tile, while "Safaris" is selected | Jeep safari, leopard or elephants |
| `experiences/train-rides.mp4` | "Train rides" | Blue/red train on the Nine Arch Bridge |
| `experiences/cultural-villages.mp4` | "Cultural villages" | Bullock cart, village life |
| `experiences/whale-watching.mp4` | "Whale watching" | Whale fluke off Mirissa |
| `experiences/tea-country.mp4` | "Tea country" | Tea estates in mist, pluckers |
| `experiences/temples.mp4` | "Temples" | Temple of the Tooth, Dambulla |

When video can't play, the hero window shows its photos and experience tiles
use their normal photos. (The final call to action uses an animated runway, no
video.)

## Preparing a clip

- **Length:** 8–15 seconds that loop smoothly (end on a frame close to the start).
- **Size:** 1920×1080 (or 1280×720 for experience tiles). **Aim for under 6 MB.**
- **Format:** MP4 (H.264) is required. You can also add a WebM of the same name
  (e.g. `hero.webm`), which is smaller, and browsers that support it will use it.
- **No sound needed:** clips always play muted.
- **Rights:** use your own footage, or stock licensed for commercial use
  (Pexels Videos and Coverr are free; Artgrid and Storyblocks are paid).

With [HandBrake](https://handbrake.fr) (free): choose the *Web → Vimeo YouTube 720p30*
or *1080p30* preset, set *Constant Quality* to about 24, and remove the audio track.

## How it behaves (built in)

- Nothing downloads until the visitor scrolls near the section.
- It plays only while on screen (Experiences: only for the selected item) and pauses otherwise.
- Visitors with *reduced motion* or *data saver* turned on see the still photo instead.
