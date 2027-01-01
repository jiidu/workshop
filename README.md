# Jiidu's Workshop

Free open source games and software for the browser, from a developer who values Linux, the open source world and the games of the 90s. Like freeware, but with the source code.

🎮 **[Games](https://jiidu.github.io/workshop/#games)**

💾 **[Software](https://jiidu.github.io/workshop/#software)**

![The page as a Linux desktop, with a window for each project](docs/screenshot.webp)

The desktop looks like COSMIC, and can also look like GNOME, KDE Plasma or the 90s, each with a dark and a light theme. Choose in the start menu.

## Games

| Game                                                                    | Description                                                                                         | Source                                                                        |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [Sisu Rally](https://sisurally.net)                                     | Finnish rally through forest stages                                                                 | [jiidu/sisurally](https://github.com/jiidu/sisurally)                         |
| [LibreWild](https://librewild.org)                                      | An open source nature quiz with real photos and recordings                                          | [jiidu/librewild](https://github.com/jiidu/librewild)                         |
| [Arkeol](https://jiidu.github.io/arkeol/)                               | An archaeology game inspired by Spelunky and Minecraft                                              | [jiidu/arkeol](https://github.com/jiidu/arkeol)                               |
| [LokiChess](https://lokichess.com)                                      | Chess against a Stockfish AI or a friend, with a coach                                              | [jiidu/lokichess](https://github.com/jiidu/lokichess)                         |
| [NetHack 4D](https://jiidu.github.io/nethack-4d/)                       | NetHack in 3D, on its way to real time. Early work in progress                                      | [jiidu/nethack-4d](https://github.com/jiidu/nethack-4d)                       |
| [GnuHL](https://jiidu.github.io/gnuhl/)                                 | Slow, heavy 2-on-2 open source hockey with pixel art. Early prototype                               | [jiidu/gnuhl](https://github.com/jiidu/gnuhl)                                 |
| [Spotti](https://jiidu.github.io/spotti/)                               | 3D skateboarding on one spot: ten stairs, a handrail and replays                                    | [jiidu/spotti](https://github.com/jiidu/spotti)                               |
| [ReTux-web](https://jiidu.github.io/retux-web/)                         | The open source penguin platformer by The Diligent Circle, ported to the browser                    | [jiidu/retux-web](https://github.com/jiidu/retux-web)                         |
| [Jump n Bump Adventure](https://jiidu.github.io/jump-n-bump-adventure/) | A side-scrolling platformer based on the DOS classic Jump 'n Bump. Unofficial fan game, early alpha | [jiidu/jump-n-bump-adventure](https://github.com/jiidu/jump-n-bump-adventure) |
| [TuxMart](https://jiidu.github.io/TuxMart/)                             | 3D shopping cart racing in a four-storey mall, for one or two players                               | [jiidu/TuxMart](https://github.com/jiidu/TuxMart)                             |

## Software

| Program                                        | Description                                                                            | Source                                                |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| [LibreWild](https://librewild.org)             | Nature quiz with real photos and recordings                                            | [jiidu/librewild](https://github.com/jiidu/librewild) |
| [gitree](https://jiidu.github.io/gitree/)      | Draws the history of a git repository as a growing tree                                | [jiidu/gitree](https://github.com/jiidu/gitree)       |
| [DartDog](https://jiidu.github.io/dartdog/)    | Darts scoreboard with checkout suggestions, statistics and experimental camera scoring | [jiidu/dartdog](https://github.com/jiidu/dartdog)     |
| [Lyrebird](https://jiidu.github.io/lyrebird/)  | Procedural music generator and Web Audio engine for games                              | [jiidu/lyrebird](https://github.com/jiidu/lyrebird)   |
| [Teksti-TV](https://jiidu.github.io/tekstitv/) | News, sports and weather from Finland as a light teletext for feature phones           | [jiidu/tekstitv](https://github.com/jiidu/tekstitv)   |

## About this repository

This repository holds the page that lists the projects. It is a static page with no build step: open `index.html` in a browser to see it. Each project is one window in `index.html`, and `data-folders` tells which folders it is in. The styles of the desktops are in `css/desktops.css`, and the wallpapers are drawn in `js/wallpaper-painter.js`. It replaces the earlier `jiidu/games` and `jiidu/software`, and has the history of both.

The mascot is the penguin in `js/penguin.js`. It can skateboard, fish and play football: each toy has its own file, built on `js/toys.js`.

## Contributing

Ideas, code and media are all welcome! I make my projects in the hope that others will enjoy them and find them useful too, so feel free to join in. See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

## License

Copyright (C) 2026 [JP Hakoluoto](https://github.com/jiidu). The code of this page is free software, released under the [GNU General Public License version 3](LICENSE) or any later version.

The screenshots in `img/` show the listed projects and follow the licenses of those projects.
