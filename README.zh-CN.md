<div align="right">

[English](README.md) · **简体中文**

</div>

# 听澜 · TINGLAN

一个本地优先的 Web 音乐搜索、在线播放和下载播放器。听澜为 [musicdl](https://github.com/CharlesPikachu/musicdl) 提供的音乐源客户端增加了简洁的网页界面。

## 功能

- 多源搜索，结果随各音源响应逐条显示。
- 通过后端音频代理播放，支持 HTTP Range 进度拖动。
- 浏览精选歌单和榜单，查看同步歌词。
- 下载歌曲并查看实时进度。
- 切换白天和黑夜主题。

本仓库按当前运行中的听澜页面整理。默认开启咪咕音乐，也可在页面上启用网易云、酷我、QQ 音乐、波点音乐和 JOOX。

## 本地运行

需要 Python 3.11，以及能够访问对应音乐服务的网络。

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
```

浏览器打开 <http://127.0.0.1:5000>。可用 `PORT=8080 python app.py` 指定端口。

音乐源客户端由 `musicdl==2.14.2` 提供，版本与当前听澜运行环境一致。应用通过后端代理传输音频，下载文件放在 `downloads/` 目录，该目录已从 Git 排除。

## 目录结构

- `app.py`：Flask 路由、音乐源插件配置、流式搜索、音频代理、歌词和下载进度。
- `track_match.py`：歌单播放的曲目匹配逻辑。
- `static/`：听澜界面、主题、发现页数据和封面素材。
- `tests/`：曲目匹配和歌单播放的专项测试。

## 音乐源与许可

本项目基于 [CharlesPikachu/musicdl](https://github.com/CharlesPikachu/musicdl) 仓库中的 Web 播放器示例，并将音乐源客户端作为依赖安装。上游项目及本仓库中由其衍生的代码遵循 [PolyForm Noncommercial License 1.0.0](LICENSE)。`musicdl` 软件包也使用该许可，使用前请阅读许可条款。

音乐搜索、播放和下载依赖各音乐平台的可用性与服务条款。请遵守适用的版权规则和平台规定。
