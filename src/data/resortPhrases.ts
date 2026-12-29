export type PhraseCategory = 'gear' | 'lift' | 'safety';

export interface ResortPhrase {
  id: string;
  category: PhraseCategory;
  zh: string;
  jp: string;
  romaji: string;
  note?: string;
}

export const PHRASE_CATEGORY_LABELS: Record<'all' | PhraseCategory, string> = {
  all: '全部',
  gear: '裝備與固定器',
  lift: '纜車與雪道',
  safety: '安全與休息',
};

export const RESORT_PHRASES: ResortPhrase[] = [
  // 裝備與固定器
  {
    id: 'jp-gear-1',
    category: 'gear',
    zh: '我是 Regular（左腳在前），請幫我調整固定器。',
    jp: 'レギュラー（左足前）です。バインディングを調整してもらえますか？',
    romaji: 'Regyurā (hidari-ashi mae) desu. Baindingu o chōsei shite moraemasu ka?',
  },
  {
    id: 'jp-gear-2',
    category: 'gear',
    zh: '我是 Goofy（右腳在前），請幫我調整固定器。',
    jp: 'グーフィー（右足前）です。バインディングを調整してもらえますか？',
    romaji: 'Gūfī (migi-ashi mae) desu. Baindingu o chōsei shite moraemasu ka?',
  },
  {
    id: 'jp-gear-3',
    category: 'gear',
    zh: '雪鞋有點太緊／腳痛，可以換大半號嗎？',
    jp: 'ブーツが少しきついです。ハーフサイズ大きいものに交換できますか？',
    romaji: 'Būtsu ga sukoshi kitsui desu. Hāfu saizu ōkii mono ni kōkan dekimasu ka?',
  },
  {
    id: 'jp-gear-4',
    category: 'gear',
    zh: '請問可以借螺絲起子調固定器嗎？',
    jp: 'バインディングを直すので、ドライバーを借りられますか？',
    romaji: 'Baindingu o naosu node, doraibā o kariraremasu ka?',
  },
  // 纜車與雪道
  {
    id: 'jp-lift-1',
    category: 'lift',
    zh: '我是單板初學者，上／下纜車可以請您稍微放慢速度嗎？',
    jp: 'スノーボード初心者です。リフトのスピードを少し落としてもらえますか？',
    romaji: 'Sunōbōdo shoshinsha desu. Rifuto no supīdo o sukoshi otoshite moraemasu ka?',
  },
  {
    id: 'jp-lift-2',
    category: 'lift',
    zh: '請問這條纜車上去後，有適合初學者的綠線嗎？',
    jp: 'このリフトの上には、初心者向けのコースがありますか？',
    romaji: 'Kono rifuto no ue ni wa, shoshinsha-muke no kōsu ga arimasu ka?',
  },
  {
    id: 'jp-lift-3',
    category: 'lift',
    zh: '請問往山腳／巴士站要走哪一條雪道？',
    jp: 'ベース（バス停）へ戻るには、どのコースを行けばいいですか？',
    romaji: 'Bēsu (basutei) e modoru ni wa, dono kōsu o ikeba ii desu ka?',
  },
  {
    id: 'jp-lift-4',
    category: 'lift',
    zh: '不好意思，請問這條纜車最後一班是幾點？',
    jp: 'すみません、このリフトの最終は何時ですか？',
    romaji: 'Sumimasen, kono rifuto no saishū wa nanji desu ka?',
  },
  // 安全與休息
  {
    id: 'jp-safety-1',
    category: 'safety',
    zh: '不好意思，剛剛撞到／摔倒了，你還好嗎？',
    jp: 'すみません！大丈夫ですか？怪我はありませんか？',
    romaji: 'Sumimasen! Daijōbu desu ka? Kega wa arimasen ka?',
  },
  {
    id: 'jp-safety-2',
    category: 'safety',
    zh: '有人受傷無法移動，請幫我們聯絡雪場巡邏隊（Patrol）！',
    jp: '怪我をして動けません。パトロールを呼んでいただけますか？',
    romaji: 'Kega o shite ugokemasen. Patorōru o yonde itadakemasu ka?',
    note: '緊急時可直接將此全螢幕大字給附近雪友或纜車人員看',
  },
  {
    id: 'jp-safety-3',
    category: 'safety',
    zh: '請問這附近有休息室或洗手間嗎？',
    jp: 'この近くに休憩所やトイレはありますか？',
    romaji: 'Kono chikaku ni kyūkeijo ya toire wa arimasu ka?',
  },
  {
    id: 'jp-safety-4',
    category: 'safety',
    zh: '謝謝你的幫忙，祝你今天滑得開心！',
    jp: 'ありがとうございます！良い滑りを！',
    romaji: 'Arigatō gozaimasu! Yoi suberi o!',
  },
];
