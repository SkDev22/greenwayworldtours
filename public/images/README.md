# Site images: where to put each photo

Every photo on the site has a **slot**. Until a slot has a file, the site shows
a styled placeholder (a coloured gradient labelled `PHOTO · …`). To add a photo:

1. Save the photo with the **exact file name** listed below, in the listed folder.
   You can use `.jpg`, `.jpeg`, `.png`, `.webp` or `.avif`.
2. Restart `pnpm dev`, or redeploy. The site picks the photo up automatically.

> Use lowercase file names only. Only use photos you own or have a licence for.
> Images are resized and converted to modern formats automatically, so upload
> the highest quality you have (ideally 2000–3000 px on the long edge, under 5 MB).
>
> Once Sanity is connected, editors can also upload photos in the CMS. A CMS
> photo takes priority over the file here.

## Already filled

Some slots already hold temporary, free-licensed Unsplash photos (listed in
`CREDITS.md`). Replace them with your own photos whenever you like: just
overwrite the file with the same name.

## Final call-to-action background

| File | Shows | Size |
|---|---|---|
| `cta/poster.jpg` | Behind "Your next adventure starts here". Also the still image under the background video (see `public/videos/README.md`) | landscape, at least 2400 px wide, dark or moody works best |

## Social sharing

| File | Shows | Size |
|---|---|---|
| `og/default.jpg` | Preview image when a link is shared on WhatsApp, Facebook and similar | exactly 1200 × 630 |

## Tours: `tours/<tour>/1.jpg` … `5.jpg`

Photo **1** is also used on the tour's boarding-pass card. Photos 1–5 are the
tour page's hero gallery. Landscape, at least 2400 px wide.

| Folder | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| `tours/classic-cultural/` | Sigiriya at sunrise | Nine Arch Bridge, blue train | Temple of the Tooth, Kandy | Leopard in Yala | Galle Fort at dusk |
| `tours/scenic-escapes/` | Tea estates in mist | Kandy Lake | Gregory Lake, Nuwara Eliya | Madu River mangroves | Galle Fort ramparts |
| `tours/sri-ramayana/` | Seetha Amman Temple | Koneswaram Temple | Ravana Falls | Sigiriya Rock | Kelaniya Temple |
| `tours/nature/` | Elephants at Udawalawe | Pigeon Island reef | Bambarakanda Falls | Sinharaja rainforest | Nine Arch Bridge |
| `tours/north-to-south/` | Nallur Kovil, Jaffna | Ruwanweliseya, Anuradhapura | Sigiriya Lion Rock | Ella train | Whale off Mirissa |

## Destinations: `destinations/<name>.jpg` (portrait, about 3:4)

`cultural-triangle` (Sigiriya) · `hill-country` (tea estates) · `south-coast` (Galle Fort) ·
`east-coast` (Pigeon Island) · `north` (Nallur Kovil) · `wildlife-parks` (leopard, Yala) ·
`maldives` (overwater villas) · `india` (Rajasthan forts) · `dubai` (desert at dusk) ·
`thailand` (Phi Phi longtails) · `singapore` (Gardens by the Bay at night)

## Experiences: `experiences/<name>.jpg`

`safaris` · `train-rides` · `cultural-villages` · `whale-watching` · `tea-country` · `temples`

## Travel stories: `stories/1.jpg` … `4.jpg`

Photos of real travellers, used **with their permission**, next to their review.

## Gallery ("From the window seat"): `gallery/1.jpg` … `8.jpg`

1 Sigiriya at dawn · 2 Nine Arch Bridge · 3 Stilt fishermen · 4 Leopard in Yala ·
5 Galle Fort walls · 6 Tea country mist · 7 Nallur Kovil · 8 Whale off Mirissa

## Hotels (tour pages, "Where you'll stay"): `hotels/<class>-<n>.jpg`

`comfort-1` `comfort-2` `comfort-3` · `superior-1` `superior-2` `superior-3` ·
`luxury-1` `luxury-2` `luxury-3`

## Plan Your Trip destination cards: `plan/<name>.jpg`

`sri-lanka` · `maldives` · `india` · `other`
