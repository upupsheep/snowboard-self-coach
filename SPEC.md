# 單板滑雪自學與動作分析 Web App（PWA）— 系統規格書（SPEC.md）

> **文件狀態**：v1.3（Phase 1 + 趣味性優化 #1、#2、#4、#5 + Snow Sensei 隨堂教材專區已實作）  
> **線上網址**：https://upupsheep.github.io/snowboard-self-coach/  
> **目標平台**：Mobile-First PWA（預留未來透過 Capacitor / TWA 封裝為 iOS / Android App 之架構彈性）  
> **核心原則**：先求雪場真實可用、離線穩定、不造假影片與 AI 精準度；第一階段純前端 + 本地儲存，不引入登入或付費後端。

---

## 1. 產品願景與目標情境

### 1.1 目標使用者
- 自學單板滑雪者（新手至初中階），希望在沒有全程跟拍教練的情況下，有系統地安排練習順序、在纜車上複習重點、並在滑完一趟後做快速動作檢核與筆記。

### 1.2 核心使用情境
1. **台灣室內雪場（滑雪機 / 室內乾雪毯）**
   - 單次練習時間短、固定機位側拍/前拍方便、室內光線穩定。
   - 適合搭配短影片骨架分析與單一動作 Drill 反覆修正。
2. **日本戶外雪場（如志賀高原等長滑道、低溫/強反光環境）**
   - **視覺環境**：強日照雪地反光或白霧低能見度，需要深色低眩光底色 + 高對比文字與強調色。
   - **操作環境**：低溫、手指微凍或戴觸控手套，需要大觸控熱區（≥ 48–56px）與單手拇指可達的底部導覽。
   - **網路環境**：纜車途中或山谷雪道訊號不穩/無訊號，**已解鎖教材、練習筆記、打卡紀錄與日本雪場急救日語卡必須 100% 離線可讀寫**。

---

## 2. 功能範疇與邊界（Scope & Non-Goals）

### 2.1 第一階段已實作（In Scope）
- **雙軌循序解鎖學習地圖（共 8 階段，完全依個人節奏自由推進）**：
  - **基礎回溫區（Stage 1–4）**：落葉飄 → J Turn → C Turn → S Turn 基礎換刃（有基礎者可一鍵開啟「複習回溫模式」，直接解鎖 1–4 並進入進階區）。
  - **進階突破區（Stage 5–8）**：關彎控速與紅線適應 → 動能換刃與上下引伸 → 基礎刻滑入門 → 反腳與平花趣味入門。
- **教材卡片**：每階段包含學習重點、常見錯誤與秘訣（含一鍵「排雷徽章」收集）、練習 Drill、社群精選已驗證官方 YouTube 教學影片與使用者自訂影片綁定。
- **Snow Sensei 隨堂教室專區（方案 A）**：依學籽《Snow Sensei 滑雪進步全攻略》（標準版＋Carving 進階，6 章 39 單元）整理之 10 張離線教材卡片，內建原創向量關鍵動作圖解（含可互動切換三種減壓曲線與三大刻滑流派固定器角度）、Perry 叔叔隨堂口訣、單元時間軸打卡、隨堂筆記、關聯階段跳轉與原課程頁連結。
- **AI 動作分析 MVP**：選取/上傳短影片 → 瀏覽器端抽關鍵影格 + 姿態骨架偵測（透過可替換 `PoseProvider` 介面）→ 產出 **3 點可執行檢核卡** + 低信心度/角度不佳警示與重拍引導。
- **輕量遊戲化與趣味實戰（#1、#2、#4、#5）**：
  - **#1 雪道段位與通關慶祝**：Lv.1 推坡小企鵝 → Lv.6 全山雪地制霸稱號、進度條、階段全通關飄雪慶祝彈窗。
  - **#2 勾選微互動與無障礙動態控制**：純 CSS 彈跳微動畫、安全觸覺震動（`navigator.vibrate`）、雪友鼓勵 Toast，支援系統 `prefers-reduced-motion` 與手動「減少動態效果與震動」開關。
  - **#4 日本雪場大字急救日語卡**：12 句雪場常用日語（裝備、纜車雪道、安全休息），100% 離線可用並支援全螢幕純黑高對比「大字看板」模式。
  - **#5 滑行體感 Emoji 快捷標籤＋壞習慣排雷徽章**：打卡冷天免打字 Emoji 標籤（滑前／滑後皆可選）＋滑行日記頂部「壞習慣排雷徽章牆」。
- **離線與 PWA 基礎**：App Shell 與教材快取、`manifest.webmanifest`、LocalStorage + IndexedDB 本地持久化、JSON 備份匯出/匯入，並透過 GitHub Actions 自動部署至 GitHub Pages。

### 2.2 明確不做（Negative Constraints / Non-Goals）
- ❌ 第一階段**不接**會員登入、OAuth、雲端資料庫或付費訂閱後端。
- ❌ **不假造**任何 YouTube 影片 ID，亦**不撰寫爬蟲**抓取外部影片或下載影片檔。
- ❌ **不輸出偽精準 AI 分數**（例如「你的換刃分數是 87.4 分」）；低信心度時明確告知並引導重拍。
- ❌ **不永久儲存原始大型影片檔**於 IndexedDB（避免 iOS Safari 儲存配額超限導致 PWA 資料被系統清除），僅保留壓縮後的關鍵影格縮圖與分析結果 JSON。

---

## 3. 學習階段與教材設計

### 3.1 階段進度設計（8 階段：基礎回溫 + 進階突破，不綁定天數）

首次開啟 App 時可選擇起點，之後皆依個人滑行節奏推進（不綁定第幾天必須練哪一關）：
- **「已會基礎 S Turn，想複習並進階」**：Stage 1–4 預設標記為「複習回溫（已解鎖）」，Stage 5 直接開放。
- **「從零開始」**：從 Stage 1 逐關解鎖。
- 任何階段皆保留 **「我已有基礎，手動解鎖」** 按鈕，避免卡關挫敗。

#### A. 基礎回溫區（Refresher Track：隨時複習喚醒肌肉記憶）

| 階段 ID | 名稱 | 核心目標 | 常見回溫重點 |
| :--- | :--- | :--- | :--- |
| `stage-1-falling-leaf` | 1. 落葉飄（Falling Leaf） | 前刃/後刃控速、重心穩定橫滑與安全停煞 | 找回雪鞋壓舌（Toe）與坐椅子（Heel）的立刃感 |
| `stage-2-j-turn` | 2. J Turn（半彎） | 板頭直指山下起滑，順暢切刃轉向並煞停 | 克服直板加速恐懼，重心放前腳不後仰 |
| `stage-3-c-turn` | 3. C Turn（單向完整轉彎） | 穩定跨越滾落線（Fall Line），完成單側圓弧 | 確認 Heel→Toe 與 Toe→Heel 兩側是否對稱 |
| `stage-4-s-turn` | 4. S Turn 與基礎換刃 | 流暢銜接 Heel ↔ Toe 換刃，避免卡刃摔倒 | 消除「甩後腳（Counter-rotation）」，改用身體帶領板子轉向 |

#### B. 進階突破區（Progression Track：依個人節奏逐步解鎖）

| 階段 ID | 名稱 | 核心目標 | 解鎖條件（達成任一即可） |
| :--- | :--- | :--- | :--- |
| `stage-5-speed-control` | 5. 關彎控速與紅線適應 | 透過完整關彎（C 字收尾）控速、切換大/中/小彎，克服陡坡後仰與不平雪面吸震 | 完成 Stage 4 或選擇「有 S Turn 基礎」預設 |
| `stage-6-active-edge` | 6. 動能換刃與上下引伸 | 運用引伸減重（Up-unweighting）與下壓換刃，提早換刃、省力滑完長滑道不鐵腿 | 完成 Stage 5 檢核項 + 至少 1 次打卡（或手動跳級） |
| `stage-7-basic-carving` | 7. 基礎刻滑入門（Carving） | 在平整雪道立刃走雪、減少搓雪，透過傾角（Inclination/Angulation）滑出細雪痕 | 完成 Stage 6 檢核項 + 至少 1 次打卡（或手動跳級） |
| `stage-8-switch-butter` | 8. 反腳滑行與平花趣味入門 | 練習反腳（Switch）落葉飄/J/C Turn 與基礎 Ollie / Press，提升板感與聯絡道樂趣 | 完成 Stage 5 後即開放為可選趣味分支（或手動解鎖） |

### 3.2 社群精選教學頻道與已驗證影片清單（零假造原則）

綜合 Reddit (`r/snowboardingnoobs`) 與台灣/華語滑雪社群（PTT / Dcard / Threads / YouTube 高評價教學）共識，選用以下口碑最高之官方教學頻道作為各階段主要教材來源：
- **繁中 / 中文核心頻道**：**i滑雪**（台灣繁中拆解最細、常見錯誤直覺）、**Uncle Perry - The Snow Sensei**（台灣/華語超人氣單板基礎與進階）、**黃嘉藍單板教學 Huang's Snowboarding**（系統化細節與換刃/刻滑口碑極佳）。
- **英文權威頻道（Reddit 壓倒性推薦）**：**Malcolm Moore**（BASI/認證教練，動作原理與引伸/下壓換刃/刻滑講解公認第一）、**Snowboard Addiction**（從基礎到刻滑與平花完整體系）。

> 所有內建影片 ID 皆已由官方 YouTube 實測查核取得，絕不假造 ID，亦保留「使用者自行貼上 YouTube 連結綁定」與「官方搜尋入口」；連網時使用 `youtube-nocookie.com/embed/{videoId}` 播放，離線時優雅降級保留文字重點、Drill 與筆記。

| 階段 | 已驗證推薦影片（官方 YouTube ID） | 頻道 / 語言 |
| :--- | :--- | :--- |
| **1. 落葉飄** | `DmoE6Zltmf4` 前後落葉飄一次搞懂<br/>`7xzpy_v2nuA` 無敵落葉飄<br/>`RNj_cs1MMbQ` 後刃落葉飄 / `tY_3CtZjkng` 前刃落葉飄<br/>`H5Och_4QLyE` The Falling Leaf - Edge Practice | i滑雪 (繁中)<br/>Uncle Perry (繁中)<br/>黃嘉藍 (中文)<br/>All Aboard (英) |
| **2. J Turn** | `Hmns1szU3fQ` 直滑降教學超詳細版<br/>`J2HYpOV-nYM` Edge Control Drills (含 J-Turn)<br/>`nKGfL2jdQZo` How to Snowboard: Step 4 - J Turns | 黃嘉藍 (中文)<br/>Malcolm Moore (英)<br/>英文教學 (英) |
| **3. C Turn** | `Q4qjdYLKZ1w` C-Turn 秘訣——輕鬆透過慣性換刃<br/>`MOZWm1BFUVg` Your First Turns, Step by Step | Uncle Perry (繁中)<br/>Malcolm Moore (英) |
| **4. S Turn 與基礎換刃** | `q0MdqJuc46o` 如何 S 轉彎（C 與 S 銜接＋常見錯誤）<br/>`-NzDA2SzTII` 從推坡到流暢換刃教學<br/>`TfAzmNua_Yk` 想流暢換刃必須改掉「躲重心」<br/>`WQNU5xG4tr4` How to Link Turns - The S Turns | i滑雪 (繁中)<br/>黃嘉藍 (中文)<br/>黃嘉藍 (中文)<br/>All Aboard (英) |
| **5. 關彎控速與紅線適應** | `6DDlIbATM6s` STEEPER PISTES // Tactics & Technique<br/>`9M0u_nBCUiU` 陡坡不敢轉彎？試試這兩個練習<br/>`d279RuTF8XM` 高級道換刃速成篇<br/>`v3uF5omcsKw` Cat Tracks / 窄聯絡道控板技巧 | Malcolm Moore (英)<br/>i滑雪 (繁中)<br/>黃嘉藍 (中文)<br/>Malcolm Moore (英) |
| **6. 動能換刃與上下引伸** | `W3x7B0w66AQ` 順暢換刃的秘訣——向上減壓<br/>`xAvBRqjyyjo` S Turns - Early Edge Change（提早換刃）<br/>`qKwnqWxKqf0` Learn UP Unweighted Turns（引伸減重）<br/>`3_duVBqSBXM` Down Unweighted Snowboard Turns（下壓換刃） | Uncle Perry (繁中)<br/>Malcolm Moore (英)<br/>Malcolm Moore (英)<br/>Malcolm Moore (英) |
| **7. 基礎刻滑入門** | `fJj4ekhYeaE` 走刃速成！3 步安全學會刻滑<br/>`K1PPD1cBEzU` Skidding to Carving in ONE RUN<br/>`pqmOvi2-eco` From Sliding Turns to True Carving<br/>`pE7vWI7h4lc` Progressive Knee Steering | 黃嘉藍 (中文)<br/>Malcolm Moore (英)<br/>Snowboard Addiction (英)<br/>Malcolm Moore (英) |
| **8. 反腳與平花趣味入門** | `hoeDPtUBPqM` 如何不從零開始學反腳<br/>`wfq89SBuyN8` 如何做 Ollie 手把手教學<br/>`COxT1mwmngI` Perry 叔教你做出漂亮的 Ollie<br/>`y7uRRR8MwH0` 單板 Ollie 教學<br/>`8fdkOztGdoo` How To Ride In The Buttering Position | 中文教學 (中文)<br/>i滑雪 (繁中)<br/>Uncle Perry (繁中)<br/>黃嘉藍 (中文)<br/>Snowboard Addiction (英) |

---

## 4. AI 動作分析架構（MVP）

### 4.1 系統管線（純前端、零伺服器成本）

```mermaid
flowchart LR
    A["選取/上傳短影片<br/>(建議 5–15 秒)"] --> B["影格抽取器<br/>FrameExtractor<br/>(HTML5 Video + Canvas)"]
    B --> C["姿態偵測介面<br/>PoseProvider<br/>(MediaPipe Pose Landmarker)"]
    C --> D["品質與信心度守門員<br/>QualityGate"]
    D -->|低信心度 / 角度不佳| E["顯示警示 + 免責聲明<br/>+ 重拍引導卡"]
    D -->|達標| F["階段規則檢核引擎<br/>SnowboardRuleEvaluator"]
    F --> G["輸出 3 點可執行檢核卡<br/>+ 骨架疊圖影格"]
```

### 4.2 可替換的 `PoseProvider` 介面設計
- 預設實作：`MediaPipePoseProvider`（使用 `@mediapipe/tasks-vision` 的 `PoseLandmarker`，搭配輕量模型 `pose_landmarker_lite`，**Lazy Load** 僅在進入分析頁時載入，不拖慢首屏）。
- 測試/離線備援：`MockPoseProvider`（供單元測試與開發模式驗證 UI 流程；若離線且尚未快取模型檔案，則明確提示「需連網下載一次 AI 姿態模型（約 5MB）後方可離線使用」）。
- 未來擴充：可無痛替換為 `MoveNetProvider` 或雲端 `VisionLLMProvider`，UI 與儲存層無需改動。

### 4.3 影格抽取與指標計算（可解釋、不玄學）
- **抽幀策略**：依影片長度均勻抽取 `8` 張關鍵影格（限制解析度最長邊 ≤ 640px 以兼顧手機記憶體與推論速度）。
- **基礎幾何特徵**（僅取高穩定度之關鍵點：肩、髖、膝、踝）：
  1. **膝關節屈曲角（Knee Flexion）**：判讀雙膝是否有基本緩衝彎曲（站太直容易失衡與卡刃）。
  2. **上下半身對齊度 / 肩髖平穩度（Upper-Body Stability）**：觀察肩線與髖線的劇烈擺動或過度前傾摺疊。
  3. **跨幀重心高低節奏（Vertical Rhythm）**：觀察 8 幀間髖部相對高度變化，對應不同階段（如落葉飄求穩、換刃求引伸/下壓）。
- **輸出格式**：嚴格限制為 **「3 點可執行檢核卡（3-Point Actionable Checklist）」**，每點包含：
  - 狀態標籤：`觀察良好` / `建議微調` / `無法明確判讀`
  - 一句白話觀察（非武斷診斷）
  - 一個下趟滑行可直接執行的動作提示（Actionable Cue）

### 4.4 低信心度守門與免責機制（QualityGate）
以下任一條件觸發時，**強制進入「低信心度模式」**（不強行給出確定結論，頂部醒目顯示黃/橘色警示與重拍引導）：
1. **有效偵測影格率 < 60%**（超過 4 成影格偵測不到完整人體）。
2. **核心關節平均信心度 < 0.60**（常見於寬大雪服遮擋、大雪白霧、嚴重逆光反光）。
3. **人物高度佔比 < 20%**（拍攝距離過遠，骨架點位抖動大）。
4. **影片過短（< 2 秒）或過長（> 30 秒，提醒先裁切單一動作片段）**。

**固定免責聲明**：
> 「AI 姿態偵測受雪服厚度、拍攝角度與雪地反光影響，結果僅供自學動作檢核參考，無法取代合格教練現場指導與雪道安全判斷。」

---

## 5. 資料模型設計（TypeScript Interfaces）

儲存策略採 **雙層本地持久化**：
- **`localStorage`**：輕量設定與偏好（主題模式、高對比開關、目前檢視階段、每日挑戰種子狀態）。
- **`IndexedDB`（透過 `idb` 封裝，DB 名稱 `snowboard_coach_db`, v1）**：結構化紀錄、自訂影片、筆記、分析歷史與壓縮影格縮圖。

```ts
// ==========================================
// 1. 學習教材（靜態內建 JSON，隨 PWA 離線快取）
// ==========================================
export type StageId =
  | 'stage-1-falling-leaf'
  | 'stage-2-j-turn'
  | 'stage-3-c-turn'
  | 'stage-4-s-turn'
  | 'stage-5-speed-control'
  | 'stage-6-active-edge'
  | 'stage-7-basic-carving'
  | 'stage-8-switch-butter';

export type StageTrack = 'refresher' | 'progression';

export interface StageDrill {
  id: string;
  title: string;
  environment: 'indoor' | 'resort' | 'both';
  summary: string;
  steps: string[];
  targetReps: string; // 例如："連續 3 趟綠線不坐地"
}

export interface StageMistake {
  id: string;
  mistake: string;
  whyItHappens: string;
  fixTip: string;
}

export interface CuratedVideo {
  id: string;
  videoId: string;     // 經官方 YouTube 實測查核之 11 碼 Video ID
  title: string;
  channel: string;
  language: 'zh-TW' | 'zh-CN' | 'en';
  focusTag: string;    // 例如："常見錯誤"、"動作拆解"、"實戰練習"
}

export interface VideoSearchLink {
  id: string;
  label: string;
  query: string;       // 用於產生官方 YouTube 搜尋網址
  language: 'zh' | 'en' | 'ja';
}

export interface LearningStage {
  id: StageId;
  order: number;
  track: StageTrack;   // 'refresher' (1-4) | 'progression' (5-8)
  title: string;
  subtitle: string;
  goal: string;
  prerequisiteStageId: StageId | null;
  keyPoints: string[];
  mistakes: StageMistake[];
  drills: StageDrill[];
  selfCheckItems: { id: string; label: string }[]; // 解鎖/回溫用自我檢核清單
  curatedVideos: CuratedVideo[];                   // 社群高評價已驗證官方影片
  officialSearchLinks: VideoSearchLink[];
}

// ==========================================
// 2. 使用者進度與自訂資源（IndexedDB / LocalStorage）
// ==========================================
export interface StageProgress {
  stageId: StageId;
  status: 'locked' | 'unlocked' | 'completed';
  unlockedBy: 'default' | 'preset_refresher' | 'criteria' | 'manual_skip' | null;
  checkedItemIds: string[];
  personalNote: string;
  updatedAt: string; // ISO 8601
  completedAt?: string;       // 首次通關時間（相容舊資料）
  fixedMistakeIds?: string[]; // 已克服之常見錯誤排雷徽章 ID（相容舊資料）
}

export interface SavedYouTubeVideo {
  id: string;        // UUID
  stageId: StageId;
  videoId: string;   // 經正規式驗證之 11 碼 YouTube Video ID
  title: string;     // 使用者輸入之標題或備註
  url: string;
  createdAt: string;
}

// ==========================================
// 3. 輕量遊戲化：打卡、每日一招、滑行前後自評
// ==========================================
export type RidingLocationType = 'tw_indoor' | 'jp_resort' | 'other_resort';

export interface RideSessionLog {
  id: string;        // UUID
  date: string;      // YYYY-MM-DD
  locationType: RidingLocationType;
  locationName: string; // 如："台灣室內滑雪機"、"志賀高原 燒額山"
  stageId: StageId;
  dailyDrillCompleted: boolean;
  moodTags?: string[];  // 雪況／體感 Emoji 快捷標籤 ID（相容舊資料）
  // 滑行前自評
  preSession: {
    focusGoal: string;
    confidence: 1 | 2 | 3 | 4 | 5;
  };
  // 滑行後自評（可於滑完後補填）
  postSession?: {
    achievedConfidence: 1 | 2 | 3 | 4 | 5;
    whatWorked: string;
    nextFocus: string;
    completedAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DailyChallengeState {
  date: string;      // YYYY-MM-DD
  stageId: StageId;
  drillId: string;
  completed: boolean;
  completedAt?: string;
}

// ==========================================
// 4. AI 動作分析紀錄（IndexedDB，不存原始影片）
// ==========================================
export type CheckStatus = 'good' | 'adjust' | 'unclear';

export interface ActionableCheckItem {
  id: string;
  title: string;
  status: CheckStatus;
  observation: string;
  actionCue: string;
}

export interface PoseKeyframeSnapshot {
  timestampSec: number;
  thumbnailDataUrl: string; // 低解析度 WebP/JPEG (e.g. 320px 寬) 含骨架疊圖
  avgConfidence: number;
  personHeightRatio: number;
}

export interface MotionAnalysisRecord {
  id: string;
  createdAt: string;
  stageId: StageId;
  videoMeta: {
    fileName: string;
    durationSec: number;
    width: number;
    height: number;
  };
  qualityReport: {
    isReliable: boolean;
    validFrameRatio: number;
    avgConfidence: number;
    avgPersonHeightRatio: number;
    warnings: string[];      // 例如："偵測信心度偏低（0.48），雪服寬大或反光可能影響骨架準確度"
    reshootTips: string[];   // 重拍引導
  };
  checks: ActionableCheckItem[]; // 固定產出 3 點可執行檢核
  keyframes: PoseKeyframeSnapshot[];
  providerName: string;          // 例如："mediapipe-pose-lite"
}

// ==========================================
// 5. 應用程式偏好設定（LocalStorage）
// ==========================================
export type ExperiencePreset = 'beginner' | 'has_s_turn_refresher';

export interface AppPreferences {
  highContrastSnowMode: boolean; // 雪場強光高對比模式
  selectedStageId: StageId;
  riderStance: 'regular' | 'goofy' | 'unsure';
  experiencePreset: ExperiencePreset; // 新手逐關 vs. 已有 S Turn 回溫模式
  onboardingCompleted: boolean;
  reduceMotion?: boolean;        // 減少動態效果與震動回饋（搭配系統 prefers-reduced-motion）
}
```

---

## 6. UI/UX 與資訊架構（Mobile-First）

### 6.1 底部導覽（4 分頁，單手拇指友善）
1. **學習地圖（Learn）**：雪友段位稱號＋進度條、日本雪場大字急救日語卡入口、今日一招挑戰卡片、8 階段垂直進度路徑（分「基礎回溫 1–4」與「進階突破 5–8」）。
2. **動作分析（Analyze）**：選擇階段 → 選取短影片（或模擬測試）→ 進度條顯示抽幀與骨架分析 → 3 點檢核卡 + 品質警示 + 歷史紀錄。
3. **滑行日記（Log）**：本季天數統計、壞習慣排雷徽章牆、快速新增雪季打卡（含 Emoji 體感快捷標籤）、滑行前後自評對照卡（Pre vs. Post 視覺化對比）。
4. **設定（Settings）**：雪場強光高對比開關、減少動態效果與震動開關、慣用腳（Regular / Goofy）、經驗預設切換（新手 / S Turn 回溫）、離線狀態、本地資料 JSON 匯出/匯入與重置。

### 6.2 視覺與無障礙設計規範
- **深色預設主題**：背景 `#0B111B`（深夜雪藍黑）、卡片 `#131D2D`、主強調色 `#38BDF8`（冰藍）、行動與警示色 `#F97316`（雪場橘）。
- **雪場強光高對比模式**：背景純黑 `#000000`、邊框高亮度 `#FFFFFF / #FACC15`、字體加粗且字級微放大。
- **動態無障礙**：所有微動畫與慶祝飄雪粒子皆採純 CSS，並同時支援系統 `prefers-reduced-motion: reduce` 與 App 內手動「減少動態效果與震動」開關。
- **觸控規格**：所有主要按鈕最小高度 `48px`，核心 CTA（如「開始打卡」、「選取影片分析」）高度 `56px`。

---

## 7. 技術選型與分階段實作計畫

### 7.1 技術棧
- **建置與框架**：Vite + React 19 + TypeScript（`strict: true`）
- **樣式**：Tailwind CSS v4 + Lucide Icons
- **本地資料庫**：`idb`（IndexedDB 輕量 TypeScript 封裝）+ `localStorage`
- **PWA 與部署**：`vite-plugin-pwa`（Workbox 預快取 App Shell 與靜態教材）+ GitHub Actions 自動部署至 GitHub Pages
- **AI 姿態偵測**：`@mediapipe/tasks-vision`（Lazy-loaded，封裝於 `PoseProvider` 介面後）
- **測試**：Vitest（核心解鎖邏輯、段位計算、YouTube URL 解析、品質守門與 3 點規則引擎）

### 7.2 分階段實作計畫

#### Phase 1：前端可跑垂直切片 + 離線 PWA + AI 分析 MVP + 趣味性優化（✅ 已完成並部署）
1. **專案初始化與設計系統**：Vite + React + TS + Tailwind + PWA 基礎專案，深色/雪場高對比主題、減少動態開關與 4 分頁行動版 Layout。
2. **教材資料與循序解鎖（Learn）**：8 階段繁中教材（基礎回溫 1–4 + 進階突破 5–8）、27 支社群精選已驗證 YouTube 影片、自訂 YouTube URL 綁定、個人離線筆記、自動/手動解鎖與段位稱號升級慶祝（#1）。
3. **滑行打卡、微互動與雪場工具（Log / Feedback / Phrasebook）**：IndexedDB 持久化、JSON 匯出/匯入、「今日一招挑戰」、勾選微動畫／觸覺回饋／鼓勵 Toast（#2）、日本雪場大字急救日語卡（#4）、Emoji 體感快捷標籤與壞習慣排雷徽章牆（#5）。
4. **AI 動作分析 MVP（Analyze）**：`FrameExtractor`、`PoseProvider`、`MediaPipePoseProvider`（Lazy Load）、`QualityGate` 低信心度警示與重拍引導、`SnowboardRuleEvaluator` 3 點可執行檢核卡。
5. **驗證與部署**：單元測試、`typecheck`、`build`、`390×844` / `375×812` 手機視埠檢查，並部署至 GitHub Pages。

#### Phase 2：離線體驗深化與分析精細化（進行中）
- ✅ AI 動作分析改用 MediaPipe 3D `worldLandmarks` 計算膝關節屈曲角，消除正面／跟拍 2D 投影誤判。
- ✅ 提高抽幀解析度上限至 `960px` 並加入行動版「片段起訖時間裁切」UI，改善戶外雪場遠景漏抓。
- ✅ 階段安全綠區（Green Zone）視覺化與官方標準示範對照卡（詳見獨立規格書 [ai-motion-green-zone-reference.md](docs/specs/ai-motion-green-zone-reference.md)）。
- 預先快取 MediaPipe WASM / 模型檔至 Cache Storage，達成「雪場完全無網路也能執行 AI 骨架分析」。
- Regular / Goofy 慣用腳位差異化檢核提示與影片雙畫格對照（本趟 vs. 上趟 / Personal Golden）。
- 提案 #3「今日一招」纜車盲盒抽卡與雪友雙人挑戰（視後續需求加入）。

### 7.3 延伸功能規格索引（Feature Specs）

為維持主規格書精簡並利於多階段 AI 協作，各項進階功能的詳細設計（資料模型差異、邊界條件、驗收標準）採獨立 RFC 風格放置於 `docs/specs/` 目錄下：

| 規格文件 | 主題 | 狀態 |
| :--- | :--- | :--- |
| [docs/specs/ai-motion-green-zone-reference.md](docs/specs/ai-motion-green-zone-reference.md) | AI 動作分析「階段安全綠區（Green Zone）」＋「官方標準示範對照卡」 | Implemented（已實作） |

#### Phase 3：原生 App 封裝與可選雲端同步（視需求啟動）
- 導入 Capacitor 封裝為 iOS / Android App，接原生相簿權限與更穩定的本地檔案儲存。
- 視使用者需求評估是否加入可選帳號同步或雲端教練回饋。

---

## 8. 專案檔案清單（現況）

```text
/home/antigravity/
├── SPEC.md                                 # 本規格書
├── .github/workflows/deploy-pages.yml      # GitHub Pages 自動測試與部署流程
├── .gitignore                              # Git 忽略規則
├── package.json                            # 專案依賴與 scripts (dev, build, typecheck, test)
├── tsconfig.json                           # TypeScript 嚴格模式設定
├── vite.config.ts                          # Vite + Tailwind + vite-plugin-pwa (--mode pages 支援)
├── index.html                              # Mobile viewport、theme-color、PWA meta
├── public/
│   └── icons/icon.svg                      # PWA 向量圖示
└── src/
    ├── main.tsx                            # React 進入點與 Service Worker 註冊
    ├── App.tsx                             # 頂層分頁狀態、資料持久化、Toast 與慶祝彈窗協調
    ├── index.css                           # Tailwind 導入、雪場高對比變數與克制 CSS 動畫
    ├── types/
    │   └── domain.ts                       # 第 5 節定義之完整資料模型
    ├── data/
    │   ├── stages.ts                       # 8 大單板學習階段繁中教材與 27 支已驗證官方影片
    │   ├── snowSenseiCourse.ts             # Snow Sensei 6 章 39 單元（10 張隨堂教材卡片）
    │   ├── resortPhrases.ts                # 日本雪場 12 句離線急救日語資料（#4）
    │   └── moodTags.ts                     # 6 個滑行體感 Emoji 快捷標籤（#5）
    ├── lib/
    │   ├── db.ts                           # IndexedDB (idb) schema 與 CRUD 封裝
    │   ├── preferences.ts                  # LocalStorage 偏好設定讀寫
    │   ├── progression.ts                  # 階段解鎖、段位稱號（#1）與今日一招挑戰演算法
    │   ├── feedback.ts                     # 觸覺震動、prefers-reduced-motion 與鼓勵語（#2）
    │   ├── youtube.ts                      # YouTube URL 驗證、ID 解析與安全嵌入工具
    │   └── analysis/
    │       ├── poseProvider.ts             # 可替換 PoseProvider 介面與關鍵點常數
    │       ├── mediapipeProvider.ts        # MediaPipe PoseLandmarker Lazy-Load 實作
    │       ├── frameExtractor.ts           # HTML5 Video 抽幀與骨架疊圖 Canvas 繪製
    │       └── evaluator.ts                # QualityGate 守門員與 3 點可執行檢核引擎
    ├── components/
    │   ├── BottomNav.tsx                   # 單手拇指底部 4 分頁導覽列
    │   ├── OfflineBanner.tsx               # 離線狀態提示條
    │   ├── DailyChallengeCard.tsx          # 今日一招挑戰卡片
    │   ├── CelebrationModal.tsx            # 階段通關與段位晉級飄雪慶祝彈窗（#1）
    │   ├── FeedbackToast.tsx               # 頂部自動消失雪友鼓勵 Toast（#2）
    │   ├── PhrasebookModal.tsx             # 日本雪場日語清單與全螢幕大字看板（#4）
    │   ├── StageDetailModal.tsx            # 階段教材、排雷徽章鈕（#5）、影片、自評與筆記
    │   ├── CoursePoseDiagram.tsx           # 10 組離線原創 SVG 關鍵動作藍圖（含互動切換）
    │   ├── CourseCardModal.tsx             # Snow Sensei 隨堂教室彈窗（重點、課綱打卡、隨堂筆記）
    │   ├── RideLogForm.tsx                 # 滑行打卡與 Emoji 快捷標籤表單（#5）
    │   ├── PrePostCompareCard.tsx          # 滑行前後自評對照卡與體感標籤（#5）
    │   └── AnalysisResultCard.tsx          # 3 點檢核卡、低信心度警示與影格縮圖
    ├── pages/
    │   ├── LearnPage.tsx                   # 學習地圖、段位稱號（#1）與日語卡入口（#4）
    │   ├── AnalyzePage.tsx                 # AI 動作分析主頁
    │   ├── LogPage.tsx                     # 滑行日記、統計與壞習慣排雷徽章牆（#5）
    │   └── SettingsPage.tsx                # 高對比、減少動態（#2）、備份匯出/匯入與重置
    └── __tests__/
        ├── progression.test.ts             # 階段解鎖、段位稱號與每日挑戰測試
        ├── youtube.test.ts                 # YouTube URL 解析與內建影片 ID 完整性測試
        └── evaluator.test.ts               # 低信心度警示與 3 點檢核引擎測試
```

---

## 9. 風險清單與緩解策略

| 風險類別 | 風險描述 | 緩解策略 |
| :--- | :--- | :--- |
| **iOS Safari 影片編碼相容** | iPhone 拍攝之 4K HDR / HEVC `.mov` 影片在部分瀏覽器解碼慢或記憶體溢位 | 抽幀時將 Canvas 縮放至最長邊 ≤ 640px、逐幀釋放資源、限制分析片段建議 5–15 秒，並在解碼失敗時顯示明確轉檔/重選提示。 |
| **AI 模型首次載入與離線限制** | MediaPipe WASM 與 `.task` 模型檔案約 5–8MB，雪場弱網環境可能載入失敗 | 採用 Lazy Load 不影響教材閱讀；提供清楚的載入進度與失敗重試；Phase 2 將模型檔納入 Cache Storage 預快取。 |
| **雪地拍攝環境導致誤判** | 寬大雪服、背光、雪霧、人物過遠會讓骨架關鍵點大幅抖動 | 實作 `QualityGate` 強制過濾低信心度結果，絕不輸出假分數，直接切換為「重拍引導卡」。 |
| **iOS PWA 本地資料被系統回收** | iOS Safari 若長時間未開啟 PWA 或 IndexedDB 容量過大，可能清除儲存空間 | 絕不將原始影片檔存入 IndexedDB，僅存文字紀錄與極小縮圖；在設定頁提供一鍵「匯出/匯入 JSON 備份」。 |
| **YouTube 離線無法觀看** | 教學影片依賴外部 YouTube 平台，無網路時無法播放 | 不爬蟲、不快取影片本體；離線時優雅降級顯示文字重點、Drill 步驟與個人筆記。 |

---

## 10. 驗收標準與驗證指令（Phase 1 完成時交付）

Phase 1 實作完成後，將執行並回報以下驗證結果：

1. **靜態型別檢查（Typecheck）**
   ```bash
   npm run typecheck   # tsc --noEmit
   ```
2. **單元測試（Unit Tests）**
   ```bash
   npm run test        # vitest run
   ```
3. **生產環境建置與 PWA 產物檢查（Build）**
   ```bash
   npm run build       # vite build（驗證 dist/、manifest.webmanifest、sw.js 產出）
   ```
4. **手機版視埠實測（Mobile Viewport Verification）**
   - 啟動預覽並於 `390×844`（iPhone 14/15 尺寸）與 `375×812`（小螢幕手機）檢視：
     - 4 個主要分頁無水平溢位（No horizontal overflow）。
     - 深色主題與「雪場強光高對比模式」切換正常、文字清晰。
     - 觸控按鈕間距與高度達標（≥ 48px）。
     - 核心流程可完整操作：檢視教材 → 勾選檢核解鎖下一階段 → 打卡前後自評 → 上傳短片/測試分析流程並驗證低信心度提示卡。
