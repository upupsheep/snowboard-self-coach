# Feature Spec：AI 動作分析「階段安全綠區（Green Zone）」與「官方標準示範對照」

> **文件狀態**：Implemented（已實作並驗證）  
> **所屬主規格書**：[SPEC.md](../../SPEC.md)  
> **最後更新**：2026-12-31  
> **設計決策來源**：`/grill-me` 需求對齊（雙軌制：階段安全綠區＋預設收合官方 YouTube 指定秒數示範）

---

## 1. 背景與問題定義

在實測 CASI-ACMS 官方標準動作影片並導入 3D `worldLandmarks` 與片段裁切後，AI 動作分析已能穩定辨識滑手骨架與屈膝緩衝。但單純只給「觀察良好／建議微調」文字，使用者仍常有兩個疑問：
1. **「我距離合理動作區間有多遠？」**（只看文字不知道自己是剛好擦邊，還是差很多）
2. **「這個階段的標準動作實際上長什麼樣子？」**（想當場對照權威示範畫面）

### 為何不做「單一教練 Golden Benchmark 相似度打分」？
1. **身體比例差異**：軀幹與腿長比例不同，相同重心下降幅度會呈現不同絕對座標與前傾角，直接疊圖或比對單一教練數值容易誤判。
2. **關節活動度與站姿差異**：新手踝／髖關節活動度與職業教練不同，硬追四級教練的深蹲或大傾角反而容易誘發折腰代償。
3. **雪道坡度與機位差異**：綠線與紅線坡度不同，正面、側面、跟拍角度也不同，無法做 2D 畫面硬對齊。
4. **版權與離線原則**：依主規格書 [SPEC.md](../../SPEC.md) 負面約束，不下載外部 YouTube 影片檔打包進 App，亦不輸出偽精準 0–100 總分。

因此本功能採用 **「雙軌制」**：以生物力學比例無關的 **階段安全綠區（Green Zone）** 呈現約略整數與區間條，並搭配 **預設收合的官方 YouTube 指定秒數示範對照卡**。

---

## 2. 功能範疇（Scope & Non-Goals）

### In Scope（本輪實作）
- **3 點檢核卡視覺綠區進度條**：僅在 `QualityGate` 通過（`isReliable === true`）時顯示，每點附直覺約略整數與安全綠區條（無小數點、無 0–100 總分）。
- **階段差異化綠區**：依學習階段分「基礎穩定（Stage 1–5）」與「進階動態（Stage 6–8）」兩組重心節奏綠區。
- **預設收合之「對照標準示範」卡片**：位於 `AnalysisResultCard` 關鍵影格下方；展開後連網時嵌入 `youtube-nocookie.com/embed/{videoId}?start={sec}`（不預載 iframe），離線時優雅降級為該階段的動作觀察重點文字。
- **8 階段全覆蓋**：Stage 4 / 5 / 7 優先綁定已實測驗證之 CASI-ACMS 官方指定秒數示範；其餘 5 階段先沿用 `src/data/stages.ts` 既有的已驗證官方教學影片。
- **舊資料 100% 向後相容**：IndexedDB 既有的 `MotionAnalysisRecord` 無 `metric` 欄位時正常顯示文字檢核卡、不報錯。

### Non-Goals（本輪不做）
- ❌ 不計算「與教練的相似度百分比」或 0–100 綜合評分。
- ❌ 不下載外部影片檔或內嵌未授權影片素材。
- ❌ 不在此輪實作「釘選個人最佳（Personal Golden）雙趟並排對照」（留待下一獨立 Feature Spec）。
- ❌ 不放寬既有 `QualityGate` 守門條件；低信心度時不顯示任何綠區讀值。

---

## 3. 階段安全綠區（Green Zone）指標定義

所有指標皆轉換為一般滑雪者直覺易懂的整數單位，避免暴露原始正規化浮點數：

| 檢核項目 | 內部來源指標 | 顯示轉換公式與單位 | 適用階段 | 安全綠區（Green Zone） | 條狀視覺軸範圍 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. 膝蓋緩衝與基本站姿** | 3D `avgKneeAngle3D`（無 3D 時 fallback 2D） | **屈膝角度**：`Math.round(180 - avgKneeAngle)`，單位 `°` | 全部 Stage 1–8 | **3D：`20° – 55°`**（對應內角 `125°–160°`）<br/>2D fallback：`15° – 55°` | `0° – 70°` |
| **2. 上半身穩定度與對齊** | `avgTiltDiff`（肩線與髖線傾斜差） | **肩髖偏移量**：`Math.round(avgTiltDiff * 100)`，單位 `%` | 全部 Stage 1–8 | **`0% – 8%`**（`≤ 8%`） | `0% – 20%` |
| **3A. 重心穩定度控制** | `hipRange`（跨幀髖部相對高度起伏） | **重心起伏幅度**：`Math.round(hipRange * 100)`，單位 `%` | Stage 1–5（基礎穩定） | **`0% – 22%`**（`≤ 22%`） | `0% – 35%` |
| **3B. 引伸／下壓重心節奏** | `hipRange`（跨幀髖部相對高度起伏） | **重心起伏幅度**：`Math.round(hipRange * 100)`，單位 `%` | Stage 6–8（進階動態） | **`6% – 30%`**（`≥ 6%`） | `0% – 35%` |

> **文案範例**：
> - `屈膝約 28° ｜ 安全綠區 20°–55°`
> - `肩髖偏移約 4% ｜ 安全綠區 ≤ 8%`
> - `重心起伏約 12% ｜ 穩定綠區 ≤ 22%`（Stage 1–5）
> - `重心起伏約 10% ｜ 動能綠區 ≥ 6%`（Stage 6–8）

---

## 4. 8 階段標準示範影片對照資料設計

新增獨立資料模組 `src/data/goldenReferences.ts`（零假造原則，全數為已驗證官方 YouTube ID）：

| 階段 ID | 示範標題 | 來源頻道 | YouTube ID | 起始秒數 (`startSec`) | 離線觀察重點（降級文字） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `stage-1-falling-leaf` | 前後落葉飄一次搞懂 | i滑雪 | `DmoE6Zltmf4` | `0` | 觀察雪鞋壓舌（前刃）與微蹲坐椅（後刃）時膝蓋保持微彎不打直。 |
| `stage-2-j-turn` | Edge Control Drills (含 J-Turn) | Malcolm Moore | `J2HYpOV-nYM` | `0` | 觀察板頭直指山下加速時，上半身仍保持穩定、重心留前腳不後仰。 |
| `stage-3-c-turn` | C-Turn 秘訣——輕鬆透過慣性換刃 | Uncle Perry | `Q4qjdYLKZ1w` | `0` | 觀察跨過滾落線時肩線與骨盆同步轉向，不用後腳硬甩板尾。 |
| `stage-4-s-turn` | **CASI Level 1：Beginner S-Turns** | **CASI-ACMS** | `lfZo8pI1FJE` | **`95`** | 觀察連續 S Turn 換刃過程中雙膝保持彈性緩衝、上半身安靜對齊雪板。 |
| `stage-5-speed-control` | **CASI Evaluation：Intermediate Sliding Turns** | **CASI-ACMS** | `qu61R84NhDQ` | **`121`** | 觀察完整關彎（C 字收尾）自然控速，重心高低平順無急起急落。 |
| `stage-6-active-edge` | Learn UP Unweighted Turns（引伸減重） | Malcolm Moore | `qKwnqWxKqf0` | `0` | 觀察換刃瞬間向上引伸減壓、入彎後屈膝下壓的清晰垂直節奏。 |
| `stage-7-basic-carving` | **CASI Riding Tips：Carving** | **CASI-ACMS** | `DOnr-fw_fpc` | **`169`** | 觀察過滾落線前完成換刃立刃、透過屈膝傾角走細雪痕與流暢重心起伏。 |
| `stage-8-switch-butter` | How To Ride In The Buttering Position | Snowboard Addiction | `8fdkOztGdoo` | `0` | 觀察反腳與平花壓板時膝蓋與髖部主動移動重心、肩線保持平衡。 |

---

## 5. TypeScript 資料模型擴充

於 `src/types/domain.ts` 擴充（完全向後相容）：

```ts
export interface CheckMetricBar {
  /** 約略整數讀值（用於標記點位置） */
  value: number;
  /** 視覺進度條最小值與最大值 */
  scaleMin: number;
  scaleMax: number;
  /** 安全綠區上下界 */
  greenMin: number;
  greenMax: number;
  /** 顯示文案，例如 "屈膝約 28°" */
  valueLabel: string;
  /** 綠區說明，例如 "安全綠區 20°–55°" */
  rangeLabel: string;
}

export interface ActionableCheckItem {
  id: string;
  title: string;
  status: CheckStatus;
  observation: string;
  actionCue: string;
  /** 選填：僅於 QualityGate 通過時提供，相容舊版 IndexedDB 紀錄 */
  metric?: CheckMetricBar;
}
```

於 `src/lib/youtube.ts` 擴充 `buildEmbedUrl(videoId: string, startSec?: number)`：
- 當 `startSec && startSec > 0` 時附加 `?start=${Math.floor(startSec)}&rel=0`。

---

## 6. UI / UX 與無障礙規格

1. **綠區進度條（位於每張檢核項目卡內）**
   - 單條水平軌道（高 `8px` 圓角），背景深灰，安全綠區段以柔和翡翠綠（`bg-emerald-500/35`）標示，使用者當前位置以高對比圓點標記（落在綠區為亮綠、偏離綠區為雪場橘）。
   - 支援「雪場強光高對比模式」（`highContrastSnowMode`），軌道邊框與圓點維持清晰可辨。
2. **「對照標準示範」收合抽屜（位於 `AnalysisResultCard` 關鍵影格下方）**
   - 收合按鈕高度 ≥ `48px`（`touch-btn`），顯示「展開對照標準示範（CASI / 官方示範）」與來源標籤。
   - **預設收合**，點擊後才渲染 `youtube-nocookie` iframe（`aspect-video w-full rounded-xl`）與「在 YouTube 開啟」外部連結。
   - **離線偵測**：若 `navigator.onLine === false`（可由 `App` 或元件監聽 `online/offline` 事件），不渲染失敗的 iframe，改顯示「目前離線：無法載入示範影片，可先參考下方動作重點」＋該階段觀察重點文字。

---

## 7. 驗收標準（Acceptance Criteria）

1. `npm run typecheck`、`npm run test`、`npm run build` 全數通過。
2. **單元測試覆蓋**：
   - `evaluator.test.ts`：驗證 QualityGate 通過時 3 項檢核皆產出合理 `metric`（含 Stage 1–5 與 Stage 6–8 差異化綠區）；QualityGate 未通過時 `metric` 為 `undefined`。
   - `youtube.test.ts`：驗證 `buildEmbedUrl(videoId, startSec)` 正確產生 `start` 參數，且 `goldenReferences.ts` 全數 8 階段皆為合法 11 碼 YouTube ID。
3. **實機／手機視埠驗證（`390×844`）**：
   - Test 1 (`casi_1_level1_turns.mp4`) 顯示 3 條綠區進度條與直覺整數文案，無水平溢位。
   - 展開「對照標準示範」可載入 CASI 指定秒數（`start=95` / `121` / `169`）播放器；收合時不佔空間。
   - 低信心模擬／Test 2 未裁切片段不顯示綠區讀值，維持誠實拒判。
