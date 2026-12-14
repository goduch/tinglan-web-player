<div align="right">

**English** · [简体中文](README.zh-CN.md)

</div>

# Tinglan · 听澜

**Six music sources in one calm listening space.** Search, listen, browse playlists, follow lyrics, and download from one page. Results stream in as each source responds, so finding a song feels simple.

<p align="center">
  <img src="assets/tinglan-home.png" alt="Tinglan home page with featured playlists, charts, scene playlists, and music sources" width="100%">
</p>

## What Tinglan does

- **Switch among six sources**, with Migu enabled by default and the others available on demand.
- **See search results as they arrive** while sources are searched concurrently.
- **Play with seeking** through the backend audio proxy.
- **Browse discovery content**, including featured playlists, scenes, and chart previews.
- **Follow lyrics and downloads**, with synced lyrics and live download progress.
- **Choose a day or night theme** to suit your listening space.

## Six music sources

Tinglan uses source clients from the pinned musicdl 2.14.2 package. The current interface exposes these six sources, each wired for search, playback, and downloads. Migu is enabled by default. Toggle the others from the source chips.

| Source | What it is useful for | Default | Platform |
| --- | --- | --- | --- |
| Migu Music | The default source, ready on first launch, with Chinese and multilingual catalog coverage. | On | [music.migu.cn](https://music.migu.cn/) |
| NetEase Cloud Music | Playlists and music-community discovery, including Chinese and independent artists. | Optional | [music.163.com](https://music.163.com/) |
| Kuwo Music | Many chart categories for finding new songs and genre-specific picks. | Optional | [kuwo.cn](https://www.kuwo.cn/) |
| QQ Music | Chinese pop, artist, and album searches. | Optional | [y.qq.com](https://y.qq.com/) |
| Bodian Music | A broad range of languages and genres for exploring pop across regions. | Optional | [App Store](https://apps.apple.com/cn/app/%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90/id1541981555) |
| JOOX | A source focused on Hong Kong and Southeast Asian markets and regional pop catalogs. | Optional | [joox.com](https://www.joox.com/) |

Catalogs, licensing, and playable results can vary by region and change over time. The descriptions above summarize each platform's focus. Actual results depend on what each source returns when you search.

### Source plugin

- [Official musicdl repository](https://github.com/CharlesPikachu/musicdl)
- [musicdl supported clients and API documentation](https://github.com/CharlesPikachu/musicdl/blob/master/docs/Clients.md)
- This project pins musicdl 2.14.2 in requirements.txt to match the package used by the current Tinglan page. musicdl supports additional clients, while Tinglan currently exposes the six listed above.

## Run locally

Requires Python 3.11 and network access to the selected music services.

~~~bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
~~~

Open <http://127.0.0.1:5000>. Set a different port with PORT=8080 python app.py.

Downloads are stored under downloads/, which is excluded from Git. The repository does not include downloaded songs or login credentials.

## Project layout

- app.py — Flask routes, source setup, streaming search, audio proxy, lyrics, and download progress.
- track_match.py — track matching for collection playback.
- static/ — the Tinglan interface, themes, discovery data, and artwork.
- assets/tinglan-home.png — screenshot of the current Tinglan homepage.
- tests/ — focused tests for collection matching and playback.

## License and use

This project is based on the web-player example from [CharlesPikachu/musicdl](https://github.com/CharlesPikachu/musicdl). The upstream project and code derived from it are covered by the [PolyForm Noncommercial License 1.0.0](LICENSE). Read the license before use.

Search, playback, and downloads depend on each music service's availability and terms. Follow applicable copyright rules and service terms.
