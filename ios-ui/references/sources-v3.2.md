# v3.2 研究依据与实现判断

检索日期：2026-12-02。以下区分官方行为、Web 平台能力和本包自己的近似；不引用未验证的视频编号来证明视觉一致性。

| 来源 | 能证明什么 | 不能据此声称什么 |
|---|---|---|
| [CALayerCornerCurve.continuous](https://developer.apple.com/documentation/quartzcore/calayercornercurve/continuous)（读取官方 DocC JSON 确认） | 苹果公开提供 continuous 与 circular 两种曲率类型 | 官方未在该接口公开可直接复制的数学轮廓，不能声称 n=2.5 是苹果原始公式 |
| [tabBarMinimizeBehavior](https://developer.apple.com/documentation/swiftui/view/tabbarminimizebehavior(_:))（读取官方 DocC JSON，含 onScrollDown 示例） | TabView 可选择滚动最小化行为 | 不能据此要求每个导航自动收缩，也不能证明本包的弹簧参数等于原生 |
| [Build a UIKit app with the new design, WWDC25/284](https://developer.apple.com/videos/play/wwdc2025/284/)（官方页面） | 新设计涉及导航、工具栏、搜索、控件与 Liquid Glass | 页面摘要本身不证明逐帧动画时序或 Web shader 参数 |
| [CSS Borders 4 corner-shape](https://drafts.csswg.org/css-borders-4/#corner-shape)（CSSWG 草案） | Web 原生角部形体与半径属于不同维度，角部影响边界装饰 | 草案能力不等于所有浏览器已支持；CSS角部不会自动同步自定义WebGL几何 |

实现选择：采用局部超椭圆近似连续角部，按用途计算半径；用共享 path/field 同步裁切和光学；真同心使用法线内偏移。它们是本包的工程决策。高光策略由原 SVG/Shader 的固定峰值与覆盖范围问题推导；局部可读性检测从已合成光学像素估计对比度；均需要实际渲染验证。

v3.1 保留的其他 HIG 链接是进一步阅读入口，不表示本次逐页重新审核其所有断言。包内颜色与尺寸以可复用默认值描述，未来规范更新不改变已有产品的设计授权。
