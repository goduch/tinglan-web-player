<div align="right">

**English** · [简体中文](README.zh-CN.md)

</div>

# Tinglan · 听澜

A local-first web music search, download, and streaming player. It adds a focused, responsive interface to the music-source clients provided by [musicdl](https://github.com/CharlesPikachu/musicdl).

## Features

- Search multiple music sources and stream results into the page as each source responds.
- Play through the backend audio proxy with HTTP Range seeking.
- Browse featured collections and charts, and open synchronized lyrics.
- Download tracks with live progress.
- Switch between day and night themes.

The published version uses the same source configuration as the running Tinglan page. Migu is enabled by default. NetEase, Kuwo, QQ Music, Bodian, and JOOX can be enabled in the source chips.

## Run locally

Requires Python 3.11 and network access to the music services.

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
```

Open <http://127.0.0.1:5000>. Set a different port with `PORT=8080 python app.py`.

Search-source clients are provided by `musicdl==2.14.2`, matching the package version in the current Tinglan runtime. The application streams audio through its backend and stores user downloads under `downloads/`, which is excluded from Git.

## Layout

- `app.py` — Flask routes, source plugin setup, search streaming, audio proxy, lyrics, and download progress.
- `track_match.py` — recording-title matching for collection playback.
- `static/` — the Tinglan interface, themes, discovery data, and artwork.
- `tests/` — focused tests for collection matching and playback behavior.

## Sources and terms

This project is based on the web-player example from [CharlesPikachu/musicdl](https://github.com/CharlesPikachu/musicdl), and uses its source clients as an installed dependency. The upstream project and the included derived code are covered by the [PolyForm Noncommercial License 1.0.0](LICENSE). The `musicdl` package is also distributed under that license. Review the terms before use.

Search, playback, and downloads depend on each music service's availability and terms. Use the player in accordance with applicable copyright rules and service terms.
