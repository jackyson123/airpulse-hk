import type {
  AdviceAudience,
  AdviceResult,
  AqhiLevel,
  HkoSnapshot,
  RiskTone,
} from "./types";

interface LevelAdvice {
  headline: string;
  summary: string;
  actions: string[];
}

const TONE_BY_LEVEL: Record<AqhiLevel, RiskTone> = {
  low: "good",
  moderate: "fair",
  high: "caution",
  veryHigh: "alert",
  serious: "danger",
};

const ADVICE: Record<AdviceAudience, Record<AqhiLevel, LevelAdvice>> = {
  general: {
    low: {
      headline: "空氣清新，如常活動",
      summary: "現時空氣質素健康指數屬低，一般市民戶外活動無需特別限制。",
      actions: [
        "適合散步、跑步或帶小朋友到公園",
        "打開窗戶通風，保持室內空氣流通",
        "敏感人士可如常活動，但仍留意身體反應",
      ],
    },
    moderate: {
      headline: "空氣尚可，外出無妨",
      summary: "指數屬中，一般市民可如常活動，但路邊及交通繁忙路段會較差。",
      actions: [
        "減少在交通繁忙路段及隧道口一帶逗留",
        "戶外活動每 30–45 分鐘休息一次",
        "兒童、長者及呼吸敏感人士留意咳嗽、氣促",
      ],
    },
    high: {
      headline: "污染偏高，減少戶外逗留",
      summary: "一般市民應減少戶外體力消耗，並減少在戶外逗留的時間。",
      actions: [
        "縮短戶外劇烈運動時間，改在室內或清晨進行",
        "避開主要道路、隧道口及通風差的地方",
        "外出可佩戴口罩，回家後洗臉清潔",
        "關閉向街窗戶，室內可用空氣淨化機",
      ],
    },
    veryHigh: {
      headline: "污染甚高，避免戶外活動",
      summary: "一般市民應減少戶外體力消耗，避免長時間留在戶外。",
      actions: [
        "取消或押後戶外運動、行山及單車活動",
        "留在室內並關窗，開啟空氣淨化機",
        "必須外出時戴口罩，避開繁忙馬路",
        "留意頭痛、眼澀、咳嗽等不適",
      ],
    },
    serious: {
      headline: "污染嚴重，留在室內",
      summary: "所有市民應避免戶外體力消耗，並盡量留在室內。",
      actions: [
        "停止戶外運動及長時間戶外工作",
        "關窗並開啟空氣淨化機",
        "必要外出時戴口罩，縮短行程",
        "如出現胸悶、氣促應盡快求醫",
      ],
    },
  },
  sensitive: {
    low: {
      headline: "可以如常，留意身體",
      summary: "空氣質素良好，兒童、長者及呼吸敏感人士可如常活動。",
      actions: [
        "如常外出，但避免在路邊長時間停留",
        "活動時留意有否咳嗽、氣促或胸悶",
        "隨身帶備醫生處方藥物（如適用）",
      ],
    },
    moderate: {
      headline: "宜減少戶外體力消耗",
      summary: "兒童、長者及心臟病或呼吸系統疾病患者應減少戶外體力消耗，並減少在戶外逗留。",
      actions: [
        "改為室內輕鬆活動，減少跑跳",
        "避開交通繁忙及通風差的地方",
        "按醫生指示用藥，不適即休息",
      ],
    },
    high: {
      headline: "敏感人士宜留在室內",
      summary: "應減少戶外體力消耗及減少在戶外逗留，避免深層呼吸。",
      actions: [
        "取消戶外跑跳及長時間步行",
        "出入戴口罩，避開馬路邊",
        "留在有空氣淨化的房間",
        "定時留意症狀變化",
      ],
    },
    veryHigh: {
      headline: "敏感人士應避免外出",
      summary: "應避免戶外體力消耗，盡量留在室內。",
      actions: [
        "留在室內，關閉窗戶",
        "開啟空氣淨化機，避免煮食油煙",
        "必須外出時縮短行程、戴口罩",
        "症狀加重應立即求醫",
      ],
    },
    serious: {
      headline: "敏感人士應留在家中",
      summary: "應留在室內，並避免任何戶外體力消耗。",
      actions: [
        "不要外出運動或散步",
        "關窗、開空氣淨化機，保持室內清潔",
        "按時服藥，密切留意呼吸情況",
        "出現氣促、胸悶應致電醫生或求診",
      ],
    },
  },
  exercise: {
    low: {
      headline: "適合戶外跑步、單車",
      summary: "空氣質素良好，適合跑步、踩單車及行山。",
      actions: [
        "可如常安排訓練，補水及做足熱身",
        "可選擇海濱或郊野路線",
        "日間留意紫外線，避開正午曝曬",
      ],
    },
    moderate: {
      headline: "可以運動，避開路邊",
      summary: "可維持訓練，但建議降低強度並遠離主要道路。",
      actions: [
        "改跑公園或海濱長廊，避開繁忙馬路",
        "高強度間歇訓練減量，延長休息",
        "運動後清洗面部及鼻腔",
      ],
    },
    high: {
      headline: "降低強度，縮短時間",
      summary: "空氣污染偏高，戶外劇烈運動應減量或改期。",
      actions: [
        "縮短至 30 分鐘內，降低配速",
        "改在清晨或空氣較好的時段訓練",
        "有心臟或呼吸疾病者改室內訓練",
      ],
    },
    veryHigh: {
      headline: "不建議戶外劇烈運動",
      summary: "污染甚高，應把訓練移入室內。",
      actions: [
        "改為室內體能或健身室訓練",
        "取消長課、行山及單車團",
        "如必須外出，戴口罩並降低強度",
      ],
    },
    serious: {
      headline: "停止戶外訓練",
      summary: "污染嚴重，應停止所有戶外運動。",
      actions: [
        "改為室內低強度活動",
        "避免通風差的健身房高峰時段",
        "留意身體反應，不適即停",
      ],
    },
  },
};

/** UV note + extra action, combined with AQHI guidance. */
export function uvGuidance(uvIndex: number | null): { note: string; action: string | null; strong: boolean } {
  if (uvIndex === null) {
    return {
      note: "晚上未有紫外線讀數，防曬建議只供日間參考。",
      action: "日間外出前查看即時紫外線指數，再決定防曬裝備。",
      strong: false,
    };
  }
  if (uvIndex >= 11) {
    return {
      note: "紫外線指數極高，應避免上午 11 時至下午 3 時的戶外曝曬。",
      action: "紫外線極高：必外出要 SPF 50+、闊邊帽、太陽眼鏡，並留在蔭處。",
      strong: true,
    };
  }
  if (uvIndex >= 8) {
    return {
      note: "紫外線指數甚高，短時間曝曬也可能曬傷。",
      action: "紫外線甚高：塗 SPF 50+ 防曬、戴帽及太陽眼鏡，盡量留在蔭處。",
      strong: true,
    };
  }
  if (uvIndex >= 6) {
    return {
      note: "紫外線指數高，正午時段要特別注意防曬。",
      action: "紫外線高：外出塗 SPF 30+ 防曬，戴帽，避免正午長時間曝曬。",
      strong: false,
    };
  }
  if (uvIndex >= 3) {
    return {
      note: "紫外線指數中等，戶外活動宜做基本防曬。",
      action: "紫外線中等：長時間戶外活動建議塗防曬及戴帽。",
      strong: false,
    };
  }
  return {
    note: "紫外線指數低，防曬需求不大。",
    action: "紫外線低：可如常外出。",
    strong: false,
  };
}

export function buildAdvice(input: {
  aqhi: number;
  level: AqhiLevel;
  audience: AdviceAudience;
  hko: HkoSnapshot;
}): AdviceResult {
  const { level, audience, hko } = input;
  const base = ADVICE[audience][level];
  const uv = uvGuidance(hko.status === "ok" ? hko.uvIndex : null);

  let headline = base.headline;
  if (uv.strong && (level === "low" || level === "moderate")) {
    headline = audience === "exercise" ? "空氣適合運動，紫外線甚強" : "空氣清新，紫外線甚強";
  }

  const actions = [...base.actions];
  if (uv.action) actions.push(uv.action);

  return {
    audience,
    level,
    uvIndex: hko.uvIndex,
    headline,
    summary: base.summary,
    actions,
    uvNote: uv.note,
    tone: TONE_BY_LEVEL[level],
  };
}

export function adviceTone(level: AqhiLevel): RiskTone {
  return TONE_BY_LEVEL[level];
}

export const AUDIENCE_LABELS: Record<AdviceAudience, { label: string; hint: string; icon: string }> = {
  general: { label: "一般市民", hint: "如常生活、上班上學", icon: "🏙️" },
  sensitive: { label: "兒童・長者・呼吸敏感", hint: "哮喘、心臟病、孕婦", icon: "🫁" },
  exercise: { label: "戶外跑步・單車", hint: "跑步、踩單車、行山", icon: "🏃" },
};
