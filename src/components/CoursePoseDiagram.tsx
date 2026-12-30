import { useState } from 'react';
import type { CourseDiagramKey } from '../types/domain';

interface CoursePoseDiagramProps {
  diagramKey: CourseDiagramKey;
  caption: string;
}

type UnweightMode = 'up' | 'down' | 'mid';
type CarvingSetupMode = 'duck' | 'allmtn' | 'japan';

export function CoursePoseDiagram({
  diagramKey,
  caption,
}: CoursePoseDiagramProps) {
  const [unweightMode, setUnweightMode] = useState<UnweightMode>('up');
  const [carvingSetup, setCarvingSetup] = useState<CarvingSetupMode>('duck');

  return (
    <figure className="surface-card overflow-hidden rounded-2xl border border-sky-400/30 bg-slate-950/90 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
          📐 關鍵動作圖解
        </span>
        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
          離線向量藍圖
        </span>
      </div>

      {diagramKey === 'unweighting-trio' && (
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'up', label: '向上減壓 Up' },
              { id: 'down', label: '向下減壓 Down' },
              { id: 'mid', label: '平行施壓 Mid' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setUnweightMode(item.id)}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors ${
                unweightMode === item.id
                  ? 'bg-[var(--accent-primary)] text-slate-950'
                  : 'bg-slate-800/90 text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {diagramKey === 'carving-setup' && (
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'duck', label: '八字 Duck' },
              { id: 'allmtn', label: '全山域 All-Mtn' },
              { id: 'japan', label: '日系一順 JP' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCarvingSetup(item.id)}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors ${
                carvingSetup === item.id
                  ? 'bg-[var(--accent-primary)] text-slate-950'
                  : 'bg-slate-800/90 text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-xl bg-[#070D17] p-2 border border-slate-800">
        {renderDiagramSvg(diagramKey, unweightMode, carvingSetup)}
      </div>

      <figcaption className="text-xs leading-relaxed text-[var(--text-secondary)]">
        {caption}
      </figcaption>
    </figure>
  );
}

function renderDiagramSvg(
  key: CourseDiagramKey,
  unweightMode: UnweightMode,
  carvingSetup: CarvingSetupMode
) {
  switch (key) {
    case 'gear-fit':
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label="分層穿搭與雪鞋密合示意圖">
          {/* Left: 3-Layer System */}
          <rect x="14" y="16" width="128" height="118" rx="10" fill="#0F172A" stroke="#334155" />
          <text x="26" y="36" fill="#38BDF8" fontSize="11" fontWeight="700">三層穿搭原則</text>
          <rect x="26" y="46" width="104" height="22" rx="6" fill="#1E3A5F" stroke="#38BDF8" />
          <text x="78" y="61" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="600">外層：防風防水透氣</text>
          <rect x="26" y="74" width="104" height="22" rx="6" fill="#312E81" stroke="#818CF8" />
          <text x="78" y="89" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="600">中層：依氣溫調保暖</text>
          <rect x="26" y="102" width="104" height="22" rx="6" fill="#064E3B" stroke="#34D399" />
          <text x="78" y="117" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="600">底層：排汗不穿棉質</text>

          {/* Right: Boot Heel Lock */}
          <rect x="156" y="16" width="150" height="118" rx="10" fill="#0F172A" stroke="#334155" />
          <text x="168" y="36" fill="#F97316" fontSize="11" fontWeight="700">雪鞋微蹲檢核</text>
          <path d="M188 50 L212 50 L218 96 L278 106 L278 120 L182 120 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="195" cy="108" r="8" fill="#10B981" fillOpacity="0.25" stroke="#34D399" strokeWidth="2" />
          <text x="234" y="68" fill="#34D399" fontSize="10" fontWeight="700">✓ 腳跟鎖緊不浮起</text>
          <text x="234" y="84" fill="#CBD5E1" fontSize="9.5">微蹲時腳趾微收</text>
          <text x="234" y="98" fill="#FACC15" fontSize="9.5">單穿 1 雙長筒雪襪</text>
        </svg>
      );

    case 'dbs-stance':
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label="DBS 動態平衡站姿示意圖">
          {/* Board */}
          <rect x="46" y="122" width="150" height="12" rx="6" fill="#38BDF8" fillOpacity="0.25" stroke="#38BDF8" strokeWidth="2" />
          {/* Stick figure in DBS */}
          <circle cx="121" cy="28" r="11" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
          {/* Torso */}
          <line x1="121" y1="39" x2="121" y2="74" stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" />
          {/* Arms */}
          <line x1="82" y1="54" x2="160" y2="54" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          {/* Legs (micro-bent knees) */}
          <polyline points="121,74 96,95 92,122" fill="none" stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="121,74 146,95 150,122" fill="none" stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Joint highlights */}
          <circle cx="121" cy="74" r="4.5" fill="#F97316" />
          <circle cx="96" cy="95" r="4.5" fill="#34D399" />
          <circle cx="146" cy="95" r="4.5" fill="#34D399" />
          <circle cx="92" cy="120" r="4.5" fill="#FACC15" />
          <circle cx="150" cy="120" r="4.5" fill="#FACC15" />
          {/* Callouts */}
          <text x="210" y="34" fill="#38BDF8" fontSize="11" fontWeight="700">DBS 三關節平衡</text>
          <text x="210" y="56" fill="#F97316" fontSize="10" fontWeight="600">● 髖關節：居中不折腰</text>
          <text x="210" y="76" fill="#34D399" fontSize="10" fontWeight="600">● 膝關節：彈性微彎</text>
          <text x="210" y="96" fill="#FACC15" fontSize="10" fontWeight="600">● 踝關節：動態鎖定＋3D 翻滾</text>
          <text x="210" y="118" fill="#CBD5E1" fontSize="9.5">↕ 隨坡度切換高／中／低檔位</text>
        </svg>
      );

    case 'falling-leaf':
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label="落葉飄左右橫滑軌跡示意圖">
          {/* Slope lines */}
          <line x1="20" y1="22" x2="300" y2="22" stroke="#1E293B" strokeDasharray="4 4" />
          <line x1="20" y1="132" x2="300" y2="132" stroke="#1E293B" strokeDasharray="4 4" />
          {/* Falling leaf zigzag path */}
          <path
            d="M 70 30 Q 170 46 240 60 Q 150 82 75 98 Q 165 114 235 128"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeDasharray="6 3"
          />
          {/* Stop points */}
          <circle cx="240" cy="60" r="6" fill="#F97316" />
          <circle cx="75" cy="98" r="6" fill="#F97316" />
          <text x="250" y="64" fill="#F97316" fontSize="10" fontWeight="700">立刃回正停</text>
          <text x="22" y="102" fill="#F97316" fontSize="10" fontWeight="700">停煞</text>
          {/* Labels */}
          <text x="24" y="18" fill="#94A3B8" fontSize="10">▲ 山上（Heel / Toe 推坡控速）</text>
          <text x="108" y="42" fill="#34D399" fontSize="10" fontWeight="700">重心 60% 移向右腳 →</text>
          <text x="115" y="88" fill="#34D399" fontSize="10" fontWeight="700">← 重心 60% 移向左腳</text>
          <text x="24" y="145" fill="#94A3B8" fontSize="10">▼ 山下方向（視線永遠看斜前方）</text>
        </svg>
      );

    case 'c-to-s-turn':
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label="C-Turn 到 S-Turn 滾落線換刃示意圖">
          {/* Fall line */}
          <line x1="160" y1="14" x2="160" y2="140" stroke="#475569" strokeDasharray="4 4" strokeWidth="1.5" />
          <text x="166" y="24" fill="#94A3B8" fontSize="9.5">滾落線 Fall Line</text>
          {/* S-Turn curve */}
          <path
            d="M 80 24 C 185 30, 195 66, 120 78 C 55 90, 70 124, 210 134"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Edge change highlight */}
          <circle cx="120" cy="78" r="7" fill="#F97316" fillOpacity="0.3" stroke="#F97316" strokeWidth="2.5" />
          <text x="18" y="54" fill="#34D399" fontSize="10" fontWeight="700">Toe 刃弧線</text>
          <text x="195" y="114" fill="#FACC15" fontSize="10" fontWeight="700">Heel 刃弧線</text>
          <text x="136" y="76" fill="#F97316" fontSize="10" fontWeight="700">★ 保留橫渡慣性換刃</text>
          <text x="136" y="90" fill="#CBD5E1" fontSize="9.5">視線先看 → 前腳放平 → 腳踝接力翻滾</text>
        </svg>
      );

    case 'unweighting-trio': {
      const config: Record<
        UnweightMode,
        { path: string; color: string; title: string; desc: string; apexX: number; apexY: number }
      > = {
        up: {
          path: 'M 24 104 Q 90 104 132 42 Q 165 28 202 102 Q 250 112 296 100',
          color: '#38BDF8',
          title: '向上減壓 Up-unweight',
          desc: '換刃前向上彈性引伸減重 → 過滾落線後下壓吸震立刃',
          apexX: 156,
          apexY: 36,
        },
        down: {
          path: 'M 24 54 Q 90 54 138 110 Q 165 118 202 58 Q 250 52 296 58',
          color: '#F97316',
          title: '向下減壓 Down-unweight',
          desc: '換刃瞬間主動收腿減重 → 快速翻板切入新刃（陡坡／小彎利器）',
          apexX: 156,
          apexY: 112,
        },
        mid: {
          path: 'M 24 80 L 116 80 Q 156 76 196 80 L 296 80',
          color: '#34D399',
          title: '平行施壓 Mid-unweight',
          desc: '頭部高度平穩、重心水平穿越雪板 → 如彈射般提前入彎',
          apexX: 156,
          apexY: 78,
        },
      };
      const cur = config[unweightMode];
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label={cur.title}>
          {/* Early edge change zone */}
          <rect x="115" y="18" width="82" height="106" rx="8" fill={cur.color} fillOpacity="0.1" stroke={cur.color} strokeDasharray="3 3" />
          <text x="156" y="30" textAnchor="middle" fill={cur.color} fontSize="9.5" fontWeight="700">提前入彎部署區</text>
          {/* Curve */}
          <path d={cur.path} fill="none" stroke={cur.color} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={cur.apexX} cy={cur.apexY} r="5.5" fill="#FACC15" />
          <text x="20" y="138" fill="#E2E8F0" fontSize="10" fontWeight="600">{cur.desc}</text>
        </svg>
      );
    }

    case 'terrain-tactics':
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label="全地形雪況與五大因素對策圖">
          <rect x="12" y="14" width="92" height="54" rx="8" fill="#0F172A" stroke="#38BDF8" />
          <text x="58" y="34" textAnchor="middle" fill="#38BDF8" fontSize="10.5" fontWeight="700">平坡／聯絡道</text>
          <text x="58" y="50" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">Isolation 控刃</text>
          <text x="58" y="62" textAnchor="middle" fill="#94A3B8" fontSize="9">反擰 Speed Check</text>

          <rect x="114" y="14" width="92" height="54" rx="8" fill="#0F172A" stroke="#F97316" />
          <text x="160" y="34" textAnchor="middle" fill="#F97316" fontSize="10.5" fontWeight="700">白霧／凹凸坡</text>
          <text x="160" y="50" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">Flexion 吸震</text>
          <text x="160" y="62" textAnchor="middle" fill="#94A3B8" fontSize="9">雙腿貼合地形</text>

          <rect x="216" y="14" width="92" height="54" rx="8" fill="#0F172A" stroke="#34D399" />
          <text x="262" y="34" textAnchor="middle" fill="#34D399" fontSize="10.5" fontWeight="700">鬆雪／冰面</text>
          <text x="262" y="50" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">毛毛蟲彎＋結伴</text>
          <text x="262" y="62" textAnchor="middle" fill="#94A3B8" fontSize="9">分離 Steering</text>

          {/* 5 Mechanics bar */}
          <rect x="12" y="84" width="296" height="52" rx="10" fill="#111C30" stroke="#334155" />
          <text x="160" y="102" textAnchor="middle" fill="#FACC15" fontSize="10.5" fontWeight="700">單板力學控制五大因素</text>
          <text x="160" y="122" textAnchor="middle" fill="#E2E8F0" fontSize="9.8">
            Flexion/Extension · Twist · Rotation · Fore &amp; Aft · Steering
          </text>
        </svg>
      );

    case 'style-trio':
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label="Carving 與 Freestyle 動作示意圖">
          {/* Left: Carving cross stance */}
          <rect x="14" y="14" width="142" height="122" rx="10" fill="#0F172A" stroke="#38BDF8" />
          <text x="85" y="32" textAnchor="middle" fill="#38BDF8" fontSize="10.5" fontWeight="700">Carving 十字架測距</text>
          {/* Tilted axis */}
          <line x1="88" y1="118" x2="118" y2="54" stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="64" y1="78" x2="132" y2="96" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="122" cy="46" r="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <line x1="32" y1="120" x2="136" y2="120" stroke="#475569" strokeWidth="2" />
          <text x="30" y="112" fill="#34D399" fontSize="9.5">高立刃角</text>

          {/* Right: Buttering press */}
          <rect x="164" y="14" width="142" height="122" rx="10" fill="#0F172A" stroke="#F97316" />
          <text x="235" y="32" textAnchor="middle" fill="#F97316" fontSize="10.5" fontWeight="700">Freestyle Buttering</text>
          {/* Flexed board */}
          <path d="M 186 116 Q 235 120 284 94" fill="none" stroke="#F97316" strokeWidth="4" strokeLinecap="round" />
          <circle cx="206" cy="115" r="4" fill="#FACC15" />
          <text x="235" y="72" textAnchor="middle" fill="#CBD5E1" fontSize="9.8">重心壓穩板尾／板頭</text>
          <text x="235" y="88" textAnchor="middle" fill="#94A3B8" fontSize="9.5">Butter 360 ＋ 公園先勘線</text>
        </svg>
      );

    case 'offseason-training':
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label="垂直軸與水平軸體能訓練示意圖">
          <rect x="14" y="16" width="140" height="118" rx="10" fill="#0F172A" stroke="#38BDF8" />
          <text x="84" y="36" textAnchor="middle" fill="#38BDF8" fontSize="11" fontWeight="700">↕ 垂直軸訓練</text>
          <text x="84" y="58" textAnchor="middle" fill="#E2E8F0" fontSize="10">DBS 深蹲 / 雙單腳跳箱</text>
          <text x="84" y="76" textAnchor="middle" fill="#34D399" fontSize="9.8">✓ 靜音落地・膝對腳趾</text>
          <text x="84" y="96" textAnchor="middle" fill="#94A3B8" fontSize="9.2">對應：上下減壓與雪包吸震</text>
          <text x="84" y="116" textAnchor="middle" fill="#FACC15" fontSize="9.2">＋ 足蹠部支撐穩定</text>

          <rect x="166" y="16" width="140" height="118" rx="10" fill="#0F172A" stroke="#F97316" />
          <text x="236" y="36" textAnchor="middle" fill="#F97316" fontSize="11" fontWeight="700">↻ 水平軸＋Surfskate</text>
          <text x="236" y="58" textAnchor="middle" fill="#E2E8F0" fontSize="10">Anticipation / Generation</text>
          <text x="236" y="76" textAnchor="middle" fill="#34D399" fontSize="9.8">✓ 彈力繩＆俄羅斯轉體</text>
          <text x="236" y="96" textAnchor="middle" fill="#94A3B8" fontSize="9.2">對應：換刃擰轉與核心抗旋</text>
          <text x="236" y="116" textAnchor="middle" fill="#FACC15" fontSize="9.2">＋ 衝浪滑板三種減壓</text>
        </svg>
      );

    case 'carving-setup': {
      const stanceMap: Record<
        CarvingSetupMode,
        { front: number; back: number; label: string; tip: string; color: string }
      > = {
        duck: {
          front: 15,
          back: -15,
          label: '八字刻滑參考（例：+15° / -15°）',
          tip: '雙向對稱靈活，兼顧正反腳與平花刻滑',
          color: '#38BDF8',
        },
        allmtn: {
          front: 21,
          back: 6,
          label: '全山域刻滑參考（例：+21° / +6°）',
          tip: '微前順站姿，兼顧高速切刃與全地形適應',
          color: '#34D399',
        },
        japan: {
          front: 33,
          back: 21,
          label: '日系一順參考（例：+33° / +21°）',
          tip: '雙腳同向正角度，強化面向板頭深切壓刃',
          color: '#F97316',
        },
      };
      const cur = stanceMap[carvingSetup];
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label={cur.label}>
          {/* Snowboard top view */}
          <rect x="34" y="42" width="252" height="52" rx="26" fill="#111C30" stroke={cur.color} strokeWidth="2.5" />
          <text x="48" y="72" fill="#94A3B8" fontSize="9.5" fontWeight="700">尾</text>
          <text x="262" y="72" fill={cur.color} fontSize="9.5" fontWeight="700">頭 →</text>
          {/* Back binding */}
          <g transform={`translate(115, 68) rotate(${-cur.back})`}>
            <rect x="-12" y="-22" width="24" height="44" rx="5" fill={cur.color} fillOpacity="0.28" stroke={cur.color} strokeWidth="2" />
          </g>
          {/* Front binding */}
          <g transform={`translate(205, 68) rotate(${-cur.front})`}>
            <rect x="-12" y="-22" width="24" height="44" rx="5" fill={cur.color} fillOpacity="0.28" stroke={cur.color} strokeWidth="2" />
          </g>
          <text x="115" y="34" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="700">後腳 {cur.back > 0 ? `+${cur.back}°` : `${cur.back}°`}</text>
          <text x="205" y="34" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="700">前腳 +{cur.front}°</text>
          <text x="160" y="118" textAnchor="middle" fill={cur.color} fontSize="10.5" fontWeight="700">{cur.label}</text>
          <text x="160" y="136" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">{cur.tip}（實穿須居中防 Boot Out）</text>
        </svg>
      );
    }

    case 'carving-styles':
      return (
        <svg viewBox="0 0 320 150" className="h-36 w-full" role="img" aria-label="刻滑細線軌跡與預擺提前入彎示意圖">
          {/* Carved thin line */}
          <path d="M 28 32 C 125 36, 150 78, 108 98 C 72 114, 108 134, 200 136" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
          {/* Skidded wide band for contrast */}
          <path d="M 214 34 C 266 42, 276 80, 236 106" fill="none" stroke="#F97316" strokeOpacity="0.35" strokeWidth="14" strokeLinecap="round" />
          <text x="24" y="22" fill="#38BDF8" fontSize="10" fontWeight="700">✓ 細線刻痕（走刃不搓雪）</text>
          <text x="202" y="22" fill="#F97316" fontSize="10" fontWeight="700">✗ 寬帶搓雪</text>
          {/* Early transition point */}
          <circle cx="116" cy="94" r="6" fill="#34D399" />
          <text x="128" y="92" fill="#34D399" fontSize="10" fontWeight="700">強化預擺・提前進彎</text>
          <text x="128" y="106" fill="#CBD5E1" fontSize="9.3">重心提早穿越雪板進入新弧線</text>
          <text x="204" y="128" fill="#FACC15" fontSize="9.3">微笑彎 → 滾刃 → 五大因素</text>
        </svg>
      );
  }
}
