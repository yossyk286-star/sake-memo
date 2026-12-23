export type Kind = "日本酒" | "ワイン" | "ビール" | "ウイスキー" | "焼酎" | "その他";

/** 家で飲んだときの飲み方メモ。どれも入れなくてよい */
export interface ServeNote {
  /** 割り方（例：ソーダ 1:3） */
  ratio: string;
  /** 温度（例：45℃（上燗）） */
  temp: string;
  /** 酒器・グラス */
  glass: string | null;
  /** うまくいったコツ */
  tip: string;
}

/** 裏ラベルなどに書いてある数字や原料。「精米歩合 55%」 */
export interface Spec {
  label: string;
  value: string;
}

/** 記録の画面で AI に聞いたことと答え */
export interface QA {
  q: string;
  a: string;
  at: number;
}

/** 1〜5 の評価。未入力は null */
export type Score = 1 | 2 | 3 | 4 | 5;
/** 総合評価。0.5 きざみ（0.5〜5）。0.5 きざみにする前の記録は 1〜5 の整数 */
export type Overall = 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 4.5 | 5;

export interface TastingRecord {
  id: string;
  date: string; // YYYY-MM-DD
  shop: string;
  name: string; // 銘柄・商品名
  maker: string; // 蔵元・醸造所・ワイナリー
  origin: string; // 産地（都道府県や国）
  kind: Kind | null;
  /** タイプ（純米吟醸、赤、IPA など）。選べる値は種類で変わる */
  style: string | null;
  /** 飲み方（冷酒、燗、ロック など）。選べる値は種類で変わる */
  serve: string | null;
  menuNote: string; // お店の説明
  flavors: string[]; // 感じた味
  sweetness: Score | null;
  acidity: Score | null;
  body: Score | null;
  /** 香りの華やかさ・キレ（後味の切れ）。後から増やした項目なので古い記録にはない */
  aroma?: Score | null;
  finish?: Score | null;
  overall: Overall;
  pairing: string; // 合わせた料理
  /** 1杯の値段（円）。入れていない記録や、値段の欄ができる前の記録は null か undefined */
  price?: number | null;
  /** 家のお酒（買った瓶）から記録したときの、その瓶の id */
  bottleId?: string;
  /** アルコール度数（%）。後から増やした項目なので古い記録にはない */
  abv?: number | null;
  /** 家で飲んだときの飲み方メモ。後から増やした項目なので古い記録にはない */
  serveNote?: ServeNote;
  /** この記録について AI に聞いたこと */
  qa?: QA[];
  memo: string;
  /** 飲んだ量（ml）。「1合」「中ジョッキ」などで選ぶ。入れていなければ種類ごとの目安で数える */
  ml?: number | null;
  /** 自分で付けたタグ（「金沢旅行」など。# は付けずに持つ） */
  tags?: string[];
  /** 銘柄の読み（ひらがな）。読み取りで AI が付けたときだけ */
  reading?: string;
  /** 裏ラベルから読んだスペック（精米歩合・日本酒度など） */
  specs?: Spec[];
  /** ♥ また飲みたい。後から増やした項目なので古い記録にはない */
  again?: boolean;
  /** 飲んだ場所（位置を使ってよいときだけ）。近くの前に行ったお店を出すのに使う */
  geo?: { lat: number; lng: number };
  /** 自分で撮った写真（お酒、ラベル、お店など）。何枚でも */
  photos: Blob[];
  /** 1枚だけだった頃の写真。読むときは photosOf() を使う */
  photo?: Blob | null;
  createdAt: number;
  updatedAt: number;
}

export type RecordDraft = Omit<TastingRecord, "id" | "createdAt" | "updatedAt" | "overall"> & {
  overall: Overall | null;
};

/** 家で飲むために買ったお酒（瓶・缶）。何回かに分けて記録できる */
export interface Bottle {
  id: string;
  name: string;
  kind: Kind | null;
  style: string | null;
  maker: string;
  origin: string;
  /** ラベルや AI の説明など */
  note: string;
  /** 買った値段（円） */
  price: number | null;
  /** アルコール度数（%）。後から増やした項目なので古い瓶にはない */
  abv?: number | null;
  /** 買った日 YYYY-MM-DD */
  boughtAt: string;
  /** 開けた日 YYYY-MM-DD（開けてからの日数と飲み頃の目安に使う）。後から増やした項目 */
  openedAt?: string | null;
  /** 瓶の量（ml）。残りメーターに使う。後から増やした項目 */
  size?: number | null;
  /** 飲みきったら true */
  finished: boolean;
  /** 残りわずかのしるし。後から増やした項目なので古い瓶にはない */
  low?: boolean;
  /** 自分で決めた残り（0〜1）と、決めたときの記録の数。そのあとの記録の分だけ減らしていく。後から増やした項目 */
  leftSet?: { ratio: number; count: number } | null;
  /** とっておく瓶の、開ける予定の日 YYYY-MM-DD と理由。後から増やした項目 */
  keep?: { date: string; why: string } | null;
  createdAt: number;
}
