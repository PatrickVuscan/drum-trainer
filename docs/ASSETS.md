# Asset credits

| Asset                 | Source                                                                                                                                                        | Licence and credit                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bravura notation font | [Steinberg Bravura](https://github.com/steinbergmedia/bravura), distributed by [@vexflow-fonts/bravura](https://www.npmjs.com/package/@vexflow-fonts/bravura) | SIL Open Font License; copyright Steinberg Media Technologies GmbH. Unmodified WOFF2 is bundled locally; [full notice](../public/fonts/Bravura-LICENSE.txt) ships in the public output. |

## Software and tooling

Vite generates `THIRD-PARTY-NOTICES.txt` from the bundled dependencies. Settings links to the notices.

The editor uses an unmodified [SchemaStore tsconfig schema](https://github.com/SchemaStore/schemastore/blob/acba93be37f51392e9984eb2d10181820959c5c3/src/schemas/json/tsconfig.json). Keep its [Apache 2.0 licence](licenses/SchemaStore-LICENSE.txt) and [NOTICE](licenses/SchemaStore-NOTICE.txt) with the repository.

## Drum samples

[Naked Drums](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums) recordings by Wilkinson Audio; SFZ/FLAC distribution by kinwie. The publisher's [licence declaration](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/README.md#license) and [full licence](../public/audio/NakedDrums-LICENSE.txt) specify **CC BY 4.0**, permitting public redistribution and adaptation with attribution. The public build includes the full licence and [credits](../public/audio/CREDITS.txt), linked in Settings.

All recordings below are unmodified FLAC files, renamed locally under `public/audio/`. Direct microphones are used for shells, hi-hat and ride; overheads for crashes. One strong hit per articulation keeps the download small. Project toms 1–4 use source toms 1, 2, 4 and 5, respectively, spanning the source kit's highest through lowest toms. No pitch shifting or synthetic substitutes; no sample gaps.

| Local file           | Original recording                                                                                                                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kick.flac`          | [`-Bottom_Black_D2_50_one-V4WI.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/-Bottom_Black_D2_50_one-V4WI.flac) |
| `snare.flac`         | [`-TopOne_Black_D2_50_one-TPAQ.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/-TopOne_Black_D2_50_one-TPAQ.flac) |
| `tom-1.flac`         | [`-TopOne_D3_30_one-XPRP.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/-TopOne_D3_30_one-XPRP.flac)             |
| `tom-2.flac`         | [`-TopOne_D3_30_one-LMST.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/-TopOne_D3_30_one-LMST.flac)             |
| `tom-3.flac`         | [`-TopOne_D3_30_one-A4DQ.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/-TopOne_D3_30_one-A4DQ.flac)             |
| `tom-4.flac`         | [`-TopOne_D3_30_one-6AWO.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/-TopOne_D3_30_one-6AWO.flac)             |
| `hi-hat-closed.flac` | [`HatMic_A2_30_one-G62L.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/HatMic_A2_30_one-G62L.flac)               |
| `hi-hat-open.flac`   | [`HatMic_F2_30_one-343P.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/HatMic_F2_30_one-343P.flac)               |
| `ride.flac`          | [`RideMic_D3_30_one-KDE4.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/RideMic_D3_30_one-KDE4.flac)             |
| `crash-1.flac`       | [`OH_D3_30_one-W5TF.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/OH_D3_30_one-W5TF.flac)                       |
| `crash-2.flac`       | [`OH_D3_30_one-2TAZ.flac`](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums/blob/407732a548606ac715ad8f3fbac63d9f4df77c0d/Wilkinson%20Audio/Naked%20Drums/Samples/OH_D3_30_one-2TAZ.flac)                       |

## Studio

The [control room illustration](../src/scene/studio.svg) is original project artwork. The [guitar and bass](../src/scene/guitar.ts) use original geometry and procedurally painted finishes. The [guitar](https://rvb-img.reverb.com/i/s--1PgDxmAs--/quality=medium-low,height=800,width=800,fit=contain/zqbiowdwylvjtharscmm.jpg), [bass](https://media.guitarcenter.com/is/image/MMGS7/M20443000002000-00-260x260.jpg) and [condenser microphone](https://m.media-amazon.com/images/I/617MhJ1QbCL.jpg) photos served as visual references only. No reference photos are bundled.

The [floor texture](../src/scene/oak.jpg) is a resized, recompressed diffuse map from [Wooden Floor 02](https://polyhaven.com/a/wooden_floor_02) by Charlotte Baglioni and Rico Cilliers, via Poly Haven. [CC0](https://polyhaven.com/license) permits adaptation and redistribution without attribution.
