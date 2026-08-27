export type Gift = {
  id: string;
  title: string;
  priceTHB: number;
  occasion: string[];
};

export type Offer = {
  merchantId: string;
  merchantName: string;
  brandSlug: string;
  category: string;
  cashbackRatePercent: number;
  maxCapTHB: number | null;
  systemFeePercent: number;
  offerId: number;
  networkMerchantId: number;
  hosts: string[];
  gifts: Gift[];
  mark: string;
  ink: string;
  paper: string;
};

export const SYSTEM_FEE_PERCENT = 30;

export const CATALOG: Offer[] = [
  {
    merchantId: "m_shopee",
    merchantName: "Shopee",
    brandSlug: "shopee",
    category: "marketplace",
    cashbackRatePercent: 5.5,
    maxCapTHB: 300,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 101,
    networkMerchantId: 9101,
    hosts: ["shopee.co.th", "shopee.com"],
    mark: "SP",
    ink: "#EE4D2D",
    paper: "#FFF1ED",
    gifts: [
      {
        id: "sp1",
        title: "Portable bluetooth speaker",
        priceTHB: 1290,
        occasion: ["birthday", "everyday"],
      },
      {
        id: "sp2",
        title: "Phone case",
        priceTHB: 390,
        occasion: ["everyday"],
      },
    ],
  },
  {
    merchantId: "m_lazada",
    merchantName: "Lazada",
    brandSlug: "lazada",
    category: "marketplace",
    cashbackRatePercent: 4.8,
    maxCapTHB: 250,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 102,
    networkMerchantId: 9102,
    hosts: ["lazada.co.th"],
    mark: "LZ",
    ink: "#0F146D",
    paper: "#EEF0FF",
    gifts: [
      {
        id: "lz1",
        title: "Ceramic mug set",
        priceTHB: 590,
        occasion: ["birthday", "home"],
      },
    ],
  },
  {
    merchantId: "m_konvy",
    merchantName: "Konvy",
    brandSlug: "konvy",
    category: "beauty",
    cashbackRatePercent: 8,
    maxCapTHB: 150,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 103,
    networkMerchantId: 9103,
    hosts: ["konvy.com"],
    mark: "KV",
    ink: "#C45C7A",
    paper: "#FDECF1",
    gifts: [
      {
        id: "kv1",
        title: "Laneige Lip Sleeping Mask",
        priceTHB: 890,
        occasion: ["birthday", "beauty"],
      },
      {
        id: "kv2",
        title: "Cushion compact",
        priceTHB: 1290,
        occasion: ["beauty"],
      },
    ],
  },
  {
    merchantId: "m_watsons",
    merchantName: "Watsons",
    brandSlug: "watsons",
    category: "health",
    cashbackRatePercent: 6,
    maxCapTHB: 120,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 104,
    networkMerchantId: 9104,
    hosts: ["watsons.co.th"],
    mark: "WT",
    ink: "#0077C8",
    paper: "#E7F4FC",
    gifts: [
      {
        id: "wt1",
        title: "Vitamin C set",
        priceTHB: 450,
        occasion: ["birthday", "health"],
      },
    ],
  },
  {
    merchantId: "m_central",
    merchantName: "Central Online",
    brandSlug: "central",
    category: "department",
    cashbackRatePercent: 3.5,
    maxCapTHB: 400,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 105,
    networkMerchantId: 9105,
    hosts: ["central.co.th"],
    mark: "CE",
    ink: "#1A1A1A",
    paper: "#F3F1EC",
    gifts: [
      {
        id: "ce1",
        title: "Silk scarf",
        priceTHB: 990,
        occasion: ["birthday"],
      },
      {
        id: "ce2",
        title: "Eau de parfum",
        priceTHB: 2490,
        occasion: ["birthday"],
      },
    ],
  },
  {
    merchantId: "m_powerbuy",
    merchantName: "Power Buy",
    brandSlug: "powerbuy",
    category: "electronics",
    cashbackRatePercent: 4,
    maxCapTHB: 500,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 106,
    networkMerchantId: 9106,
    hosts: ["powerbuy.co.th"],
    mark: "PB",
    ink: "#F5A100",
    paper: "#FFF6E4",
    gifts: [
      {
        id: "pb1",
        title: "Wireless earbuds",
        priceTHB: 1390,
        occasion: ["birthday", "electronics"],
      },
    ],
  },
  {
    merchantId: "m_grab",
    merchantName: "Grab",
    brandSlug: "grab",
    category: "mobility",
    cashbackRatePercent: 3,
    maxCapTHB: 80,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 107,
    networkMerchantId: 9107,
    hosts: ["grab.com"],
    mark: "GB",
    ink: "#00B14F",
    paper: "#E9F8EF",
    gifts: [
      {
        id: "gb1",
        title: "GrabGift 500",
        priceTHB: 500,
        occasion: ["birthday"],
      },
    ],
  },
  {
    merchantId: "m_foodpanda",
    merchantName: "foodpanda",
    brandSlug: "foodpanda",
    category: "food",
    cashbackRatePercent: 5.2,
    maxCapTHB: 100,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 108,
    networkMerchantId: 9108,
    hosts: ["foodpanda.co.th"],
    mark: "FP",
    ink: "#D70F64",
    paper: "#FDE7F1",
    gifts: [
      {
        id: "fp1",
        title: "Dinner voucher",
        priceTHB: 300,
        occasion: ["birthday", "food"],
      },
    ],
  },
  {
    merchantId: "m_uniqlo",
    merchantName: "Uniqlo",
    brandSlug: "uniqlo",
    category: "fashion",
    cashbackRatePercent: 6.5,
    maxCapTHB: 200,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 109,
    networkMerchantId: 9109,
    hosts: ["uniqlo.com"],
    mark: "UQ",
    ink: "#ED1C24",
    paper: "#FDECEC",
    gifts: [
      {
        id: "uq1",
        title: "Linen shirt",
        priceTHB: 990,
        occasion: ["birthday", "fashion"],
      },
    ],
  },
  {
    merchantId: "m_adidas",
    merchantName: "Adidas",
    brandSlug: "adidas",
    category: "sport",
    cashbackRatePercent: 7,
    maxCapTHB: 250,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 110,
    networkMerchantId: 9110,
    hosts: ["adidas.co.th"],
    mark: "AD",
    ink: "#000000",
    paper: "#F0F0F0",
    gifts: [
      {
        id: "ad1",
        title: "Classic cap",
        priceTHB: 850,
        occasion: ["birthday", "sport"],
      },
      {
        id: "ad2",
        title: "Ultraboost",
        priceTHB: 3200,
        occasion: ["sport"],
      },
    ],
  },
  {
    merchantId: "m_apple",
    merchantName: "Apple",
    brandSlug: "apple",
    category: "electronics",
    cashbackRatePercent: 1.5,
    maxCapTHB: 1000,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 111,
    networkMerchantId: 9111,
    hosts: ["apple.com"],
    mark: "AP",
    ink: "#555555",
    paper: "#F4F4F4",
    gifts: [
      {
        id: "ap1",
        title: "AirTag",
        priceTHB: 990,
        occasion: ["birthday", "electronics"],
      },
      {
        id: "ap2",
        title: "MagSafe charger",
        priceTHB: 1490,
        occasion: ["electronics"],
      },
    ],
  },
  {
    merchantId: "m_homepro",
    merchantName: "HomePro",
    brandSlug: "homepro",
    category: "home",
    cashbackRatePercent: 4.5,
    maxCapTHB: 300,
    systemFeePercent: SYSTEM_FEE_PERCENT,
    offerId: 112,
    networkMerchantId: 9112,
    hosts: ["homepro.co.th"],
    mark: "HP",
    ink: "#E87722",
    paper: "#FFF3E8",
    gifts: [
      {
        id: "hp1",
        title: "Ceramic diffuser",
        priceTHB: 790,
        occasion: ["birthday", "home"],
      },
    ],
  },
];
