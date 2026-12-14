<div align="right">

[English](README.md) · **简体中文**

</div>

# 听澜 · TINGLAN

**六个音源，一个清爽的听歌空间。** 搜索、试听、歌词、歌单和下载都在一页完成。结果逐条出现，点开即听，让找歌这件事回到听歌本身。

<p align="center">
  <img src="assets/tinglan-home.png" alt="听澜首页，展示精选歌单、榜单、场景歌单和音乐源" width="100%">
</p>

## 听澜能做什么

- **六个音源随手切换**，咪咕默认开启，其他来源按需打开。
- **搜索结果逐条出现**，各音源并行搜索，慢响应源不会挡住先返回的结果。
- **点开即播**，后端音频代理支持进度拖动。
- **发现页与歌单**，汇集精选、场景歌单和榜单预览。
- **歌词与下载**，查看同步歌词，并跟踪下载进度。
- **适配昼夜**，在白天和黑夜主题间切换。

## 六个音乐源

本项目锁定的 musicdl 2.14.2 提供音源客户端。听澜当前界面接入其中六个来源，均支持搜索、播放和下载。咪咕默认开启，其余来源可在顶部切换。

| 音源 | 在听澜里的侧重点 | 默认状态 | 平台入口 |
| --- | --- | --- | --- |
| 咪咕音乐 | 默认首选，打开即能搜索；覆盖华语及多语种音乐。 | 已开启 | [music.migu.cn](https://music.migu.cn/) |
| 网易云音乐 | 歌单和音乐社区内容丰富，适合沿着歌单发现华语与独立作品。 | 按需开启 | [music.163.com](https://music.163.com/) |
| 酷我音乐 | 榜单分类多，便于查找新歌、古风、电音等曲风内容。 | 按需开启 | [kuwo.cn](https://www.kuwo.cn/) |
| QQ音乐 | 适合搜索华语流行、歌手和专辑相关曲目。 | 按需开启 | [y.qq.com](https://y.qq.com/) |
| 波点音乐 | 覆盖多语种和多曲风，可用于探索华语、日韩及其他流行音乐。 | 按需开启 | [App Store](https://apps.apple.com/cn/app/%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90/id1541981555) |
| JOOX | 面向香港及东南亚市场的音乐来源，适合搜索当地语言和区域流行曲目。 | 按需开启 | [joox.com](https://www.joox.com/) |

各平台的曲库、授权范围和可播放结果会随地区及平台调整。上表描述平台侧重，具体结果以搜索时各音源的实时返回为准。

### 音源插件

- [musicdl 官方仓库](https://github.com/CharlesPikachu/musicdl)
- [musicdl 支持的音乐客户端与接口文档](https://github.com/CharlesPikachu/musicdl/blob/master/docs/Clients.md)
- 本项目在 requirements.txt 中固定使用 musicdl 2.14.2，与当前运行中的听澜页面一致。musicdl 还支持其他来源，但听澜目前只展示上表六个。

## 本地运行

需要 Python 3.11，以及能够访问对应音乐服务的网络。

~~~bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
~~~

浏览器打开 <http://127.0.0.1:5000>。可用 PORT=8080 python app.py 指定端口。

下载文件保存在 downloads/，该目录已从 Git 排除。仓库不包含下载的歌曲或登录凭据。

## 项目结构

- app.py：Flask 路由、音源配置、流式搜索、音频代理、歌词和下载进度。
- track_match.py：歌单播放的曲目匹配逻辑。
- static/：听澜界面、昼夜主题、发现页数据和封面素材。
- assets/tinglan-home.png：当前听澜首页截图。
- tests/：曲目匹配和歌单播放的专项测试。

## 许可与使用

本项目基于 [CharlesPikachu/musicdl](https://github.com/CharlesPikachu/musicdl) 仓库中的 Web 播放器示例。上游项目及本仓库中由其衍生的代码遵循 [PolyForm Noncommercial License 1.0.0](LICENSE)。使用前请阅读许可条款。

音乐搜索、播放和下载依赖各平台的可用性及服务条款。请遵守适用的版权规则和平台规定。
