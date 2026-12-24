# 横屏街景弹窗局部复测

2026-12-24，FUNC-VOXEL-01。Pixel 9a 只读模拟器，Android 17，4 GB，x86_64 Release。横屏 2424 × 1080，竖屏 1080 × 2424。保留系统栏用于核对窗口范围。

## BUG-015 建筑介绍

[点选 59 号小学](01-selected.png)，点击右侧「介绍」。原版[首屏](02-open.png)左上方露出街景，[上滑](03-scroll.png)才出现文字。修复版[首屏](04-fixed.png)左栏显示主图与操作，右侧显示地点介绍。[滚动右栏](05-scrolled.png)时左栏保持原位。参观贴士、读完返回、再次打开、收藏及取消、返回街景和[切回竖屏后打开介绍](06-portrait.png)均可操作。未单独验证自动感应出现卡片的路径。

## BUG-014 成片预览

[原街景](07-street.png)、[预览弹窗](08-preview.png)、[关闭后](09-dismissed.png)。四角各向内取 2 像素，弹窗打开时均变暗，关闭后恢复原色。左上角由 `#76B9F6` 变为 `#445D76`，再恢复为 `#76B9F6`。模拟器拍照仍超时，截图验证共用遮罩及关闭操作，未验证用户手机命中态、打卡写入或反向横屏。

## 测试范围

TypeScript 检查通过。SpotStoryModal、VoxelCaptureModal、LandscapeExperience、VoxelRoamInteraction 四套 Jest 共 27 项通过。未执行全量验收。
