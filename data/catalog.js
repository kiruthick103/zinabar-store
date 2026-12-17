// Demo surplus catalog for ZINABAR (14 categories x 10 items = 140 demo products).
// Replace demo items via /admin or directly here before live launch.

export const CATS = ["Oversized Tees","Shirts","Hoodies","Sweatshirts","Jeans","Cargos","Jackets","Footwear","Accessories","Dresses","Tops","Ethnic","Bags","Kids"];

export const SUBCATS = {
  "Oversized Tees": [
    "Plain",
    "Graphic",
    "Ringer",
    "Waffle Knit"
  ],
  "Shirts": [
    "Flannel",
    "Oxford",
    "Checked",
    "Linen"
  ],
  "Hoodies": [
    "Zipper",
    "Pullover",
    "Cropped"
  ],
  "Sweatshirts": [
    "Crewneck",
    "Printed"
  ],
  "Jeans": [
    "Baggy",
    "Wide Leg",
    "Straight",
    "Bootcut"
  ],
  "Cargos": [
    "Cargo Pants",
    "Cargo Shorts",
    "Joggers"
  ],
  "Jackets": [
    "Bomber",
    "Denim",
    "Puffer",
    "Varsity"
  ],
  "Footwear": [
    "Sneakers",
    "Slides",
    "Boots"
  ],
  "Accessories": [
    "Caps",
    "Belts",
    "Jewellery",
    "Wallets"
  ],
  "Dresses": [
    "Casual",
    "Party",
    "Shirt Dress"
  ],
  "Tops": [
    "Crop",
    "Tank",
    "Blouse"
  ],
  "Ethnic": [
    "Kurta",
    "Co-ord Set"
  ],
  "Bags": [
    "Backpack",
    "Tote",
    "Sling"
  ],
  "Kids": [
    "Boys",
    "Girls"
  ]
};

export const CAT_IMG = {
  "Oversized Tees": "collections/oversized-tees.jpg",
  "Shirts": "collections/shirts.jpg",
  "Hoodies": "collections/hoodies.jpg",
  "Sweatshirts": "collections/sweatshirts.jpg",
  "Jeans": "collections/jeans.jpg",
  "Cargos": "collections/cargos.jpg",
  "Jackets": "collections/jackets.jpg",
  "Footwear": "collections/footwear.jpg",
  "Accessories": "collections/accessories.jpg",
  "Dresses": "collections/dresses.jpg",
  "Tops": "collections/tops.jpg",
  "Ethnic": "collections/ethnic.jpg",
  "Bags": "collections/bags.jpg",
  "Kids": "collections/kids.jpg"
};

export const PROD_IMG = {
  "Oversized Tees": "products/oversized-tees.jpg",
  "Shirts": "products/shirts.jpg",
  "Hoodies": "products/hoodies.jpg",
  "Sweatshirts": "products/sweatshirts.jpg",
  "Jeans": "products/jeans.jpg",
  "Cargos": "products/cargos.jpg",
  "Jackets": "products/jackets.jpg",
  "Footwear": "products/footwear.jpg",
  "Accessories": "products/accessories.jpg",
  "Dresses": "products/dresses.jpg"
};

export const DEFAULT_ITEMS = [
  {
    "id": 1,
    "name": "Boxy Heavyweight Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 449,
    "mrp": 999,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Plain"
  },
  {
    "id": 2,
    "name": "Drop-Shoulder Garment Dyed Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 499,
    "mrp": 1199,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Plain"
  },
  {
    "id": 3,
    "name": "Acid-Wash Streetwear Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 549,
    "mrp": 1399,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Graphic"
  },
  {
    "id": 4,
    "name": "Varsity Contrast Stitch Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 479,
    "mrp": 1199,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Ringer"
  },
  {
    "id": 5,
    "name": "Rib-Collar 260 GSM Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 599,
    "mrp": 1499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Waffle Knit"
  },
  {
    "id": 6,
    "name": "Relaxed Pocket Surplus Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 399,
    "mrp": 999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Plain"
  },
  {
    "id": 7,
    "name": "Studio Graphic Back-Print Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 549,
    "mrp": 1499,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Graphic"
  },
  {
    "id": 8,
    "name": "Raglan Panelled Oversized Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 499,
    "mrp": 1299,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Ringer"
  },
  {
    "id": 9,
    "name": "Slub Jersey Box Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 429,
    "mrp": 999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Sage",
        "hex": "#8B9D83"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Waffle Knit"
  },
  {
    "id": 10,
    "name": "Archive Heavy Jersey Tee",
    "cat": "Oversized Tees",
    "audience": "Unisex",
    "price": 649,
    "mrp": 1599,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 0,
      "M": 0,
      "L": 0,
      "XL": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/oversized-tees.jpg",
    "fabric": "100% combed cotton, 240 GSM",
    "desc": "Drop-shoulder boxy streetwear cut from export surplus production.",
    "subcat": "Graphic"
  },
  {
    "id": 11,
    "name": "Brushed Oxford Button-Down",
    "cat": "Shirts",
    "audience": "Men",
    "price": 699,
    "mrp": 1799,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Oxford"
  },
  {
    "id": 12,
    "name": "Relaxed Camp Collar Resort Shirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 649,
    "mrp": 1699,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1607345366928-199ea26cfe3e?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Linen"
  },
  {
    "id": 13,
    "name": "Heavy Twill Overshirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 899,
    "mrp": 2499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1607345366928-199ea26cfe3e?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Flannel"
  },
  {
    "id": 14,
    "name": "Poplin Boxy Work Shirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 749,
    "mrp": 1899,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Oxford"
  },
  {
    "id": 15,
    "name": "Washed Chambray Everyday Shirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 799,
    "mrp": 1999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Checked"
  },
  {
    "id": 16,
    "name": "Dropped-Shoulder Cubana Shirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 599,
    "mrp": 1499,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Linen"
  },
  {
    "id": 17,
    "name": "Striped Loom Export Shirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 699,
    "mrp": 1799,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1563630423918-b58f07336ac9?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Checked"
  },
  {
    "id": 18,
    "name": "Mandarin Collar Linen-Blend Shirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 849,
    "mrp": 2199,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1563630423918-b58f07336ac9?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Linen"
  },
  {
    "id": 19,
    "name": "Corduroy Utility Overshirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 999,
    "mrp": 2699,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Rust",
        "hex": "#9E3B2B"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Flannel"
  },
  {
    "id": 20,
    "name": "Selvedge Pocket Twill Shirt",
    "cat": "Shirts",
    "audience": "Men",
    "price": 799,
    "mrp": 2199,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 0,
      "M": 0,
      "L": 0,
      "XL": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1607345366928-199ea26cfe3e?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/shirts.jpg",
    "fabric": "100% cotton Oxford / poplin weave",
    "desc": "End-of-line tailored casual shirt with clean surplus finishing.",
    "subcat": "Checked"
  },
  {
    "id": 21,
    "name": "Split-Panel Fleece Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 999,
    "mrp": 2499,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Pullover"
  },
  {
    "id": 22,
    "name": "Drop-Shoulder Core Pullover Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 899,
    "mrp": 2299,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Pullover"
  },
  {
    "id": 23,
    "name": "Garment-Washed Zip Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 1099,
    "mrp": 2799,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Zipper"
  },
  {
    "id": 24,
    "name": "400 GSM Boxy Street Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 1199,
    "mrp": 2999,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Pullover"
  },
  {
    "id": 25,
    "name": "Raw-Edge Surplus Pullover",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 949,
    "mrp": 2399,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Cropped"
  },
  {
    "id": 26,
    "name": "Half-Zip Funnel Fleece Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 1049,
    "mrp": 2599,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Zipper"
  },
  {
    "id": 27,
    "name": "Raglan Sport Loopback Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 849,
    "mrp": 2199,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Pullover"
  },
  {
    "id": 28,
    "name": "Distressed Wash Oversized Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 1149,
    "mrp": 2899,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Cropped"
  },
  {
    "id": 29,
    "name": "Kangaroo Pocket Thermal Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 999,
    "mrp": 2499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Pullover"
  },
  {
    "id": 30,
    "name": "Archive Heavy Fleece Hoodie",
    "cat": "Hoodies",
    "audience": "Unisex",
    "price": 1299,
    "mrp": 3299,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 0,
      "M": 0,
      "L": 0,
      "XL": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/hoodies.jpg",
    "fabric": "Cotton-blend brushed fleece, 360 GSM",
    "desc": "Heavyweight surplus fleece hoodie with double-lined hood.",
    "subcat": "Zipper"
  },
  {
    "id": 31,
    "name": "Loopback Raglan Sweatshirt",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 749,
    "mrp": 1899,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Crewneck"
  },
  {
    "id": 32,
    "name": "Mock-Neck Fleece Pullover",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 849,
    "mrp": 2199,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Printed"
  },
  {
    "id": 33,
    "name": "Washed Crewneck Terry Sweatshirt",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 699,
    "mrp": 1799,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Crewneck"
  },
  {
    "id": 34,
    "name": "Contrast Rib Street Crewneck",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 799,
    "mrp": 1999,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Printed"
  },
  {
    "id": 35,
    "name": "Quarter-Zip Varsity Sweatshirt",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 899,
    "mrp": 2299,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Printed"
  },
  {
    "id": 36,
    "name": "Relaxed Drop-Shoulder Crew",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 649,
    "mrp": 1599,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Crewneck"
  },
  {
    "id": 37,
    "name": "Pigment-Dyed Surplus Crewneck",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 799,
    "mrp": 1999,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Rust",
        "hex": "#9E3B2B"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Printed"
  },
  {
    "id": 38,
    "name": "Heavy Rib Hem Sweatshirt",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 749,
    "mrp": 1899,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Crewneck"
  },
  {
    "id": 39,
    "name": "Saddle-Shoulder French Terry",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 699,
    "mrp": 1699,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Crewneck"
  },
  {
    "id": 40,
    "name": "Export Studio Boxy Crewneck",
    "cat": "Sweatshirts",
    "audience": "Unisex",
    "price": 849,
    "mrp": 2199,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 0,
      "M": 0,
      "L": 0,
      "XL": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/sweatshirts.jpg",
    "fabric": "100% cotton French terry, 320 GSM",
    "desc": "Breathable loopback crewneck from last season's export run.",
    "subcat": "Printed"
  },
  {
    "id": 41,
    "name": "Wide-Leg Street Denim",
    "cat": "Jeans",
    "audience": "Men",
    "price": 999,
    "mrp": 2999,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1475178626620-a4d074967452?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1565084888279-aca607ecce0c?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Wide Leg"
  },
  {
    "id": 42,
    "name": "Relaxed Straight Vintage Wash Jeans",
    "cat": "Jeans",
    "audience": "Men",
    "price": 949,
    "mrp": 2499,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1565084888279-aca607ecce0c?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1582552938357-32b906df40cb?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Straight"
  },
  {
    "id": 43,
    "name": "Carpenter Double-Knee Denim",
    "cat": "Jeans",
    "audience": "Men",
    "price": 1199,
    "mrp": 3199,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1582552938357-32b906df40cb?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Baggy"
  },
  {
    "id": 44,
    "name": "Baggy Skate Fit Jeans",
    "cat": "Jeans",
    "audience": "Men",
    "price": 1099,
    "mrp": 2799,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Baggy"
  },
  {
    "id": 45,
    "name": "Clean Selvedge Tapered Jeans",
    "cat": "Jeans",
    "audience": "Men",
    "price": 1299,
    "mrp": 3499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1604176354204-9268737828e4?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Straight"
  },
  {
    "id": 46,
    "name": "Ecru Bull Denim Straight Jeans",
    "cat": "Jeans",
    "audience": "Men",
    "price": 999,
    "mrp": 2499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1604176354204-9268737828e4?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1525429247-0c45204d4870?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Straight"
  },
  {
    "id": 47,
    "name": "Faded Charcoal Loose Jeans",
    "cat": "Jeans",
    "audience": "Men",
    "price": 1049,
    "mrp": 2699,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1525429247-0c45204d4870?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1625697501075-29fa2ae7dfbd?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Wide Leg"
  },
  {
    "id": 48,
    "name": "Mid-Rise Cropped Ankle Denim",
    "cat": "Jeans",
    "audience": "Men",
    "price": 899,
    "mrp": 2299,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1625697501075-29fa2ae7dfbd?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1475178626620-a4d074967452?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Bootcut"
  },
  {
    "id": 49,
    "name": "Utility Patch Pocket Jeans",
    "cat": "Jeans",
    "audience": "Men",
    "price": 1149,
    "mrp": 2899,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 5,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1475178626620-a4d074967452?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1565084888279-aca607ecce0c?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Baggy"
  },
  {
    "id": 50,
    "name": "Raw Rinse Surplus Denim",
    "cat": "Jeans",
    "audience": "Men",
    "price": 999,
    "mrp": 2799,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "28": 0,
      "30": 0,
      "32": 0,
      "34": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1565084888279-aca607ecce0c?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1582552938357-32b906df40cb?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jeans.jpg",
    "fabric": "100% cotton rigid denim, 13 oz",
    "desc": "End-of-line washed denim with reinforced bar-tack stitching.",
    "subcat": "Bootcut"
  },
  {
    "id": 51,
    "name": "Six-Pocket Ripstop Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 899,
    "mrp": 2199,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Cargo Pants"
  },
  {
    "id": 52,
    "name": "Parachute Drawcord Cargo Pants",
    "cat": "Cargos",
    "audience": "Men",
    "price": 999,
    "mrp": 2499,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Cargo Pants"
  },
  {
    "id": 53,
    "name": "Tapered Twill Utility Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 849,
    "mrp": 1999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Joggers"
  },
  {
    "id": 54,
    "name": "Bellow-Pocket Relaxed Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 949,
    "mrp": 2399,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Cargo Pants"
  },
  {
    "id": 55,
    "name": "Convertible Zip-Off Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 1099,
    "mrp": 2799,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1584865288642-42078afe6942?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Cargo Shorts"
  },
  {
    "id": 56,
    "name": "Wide-Cut Pleated Knee Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 999,
    "mrp": 2499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1584865288642-42078afe6942?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Cargo Pants"
  },
  {
    "id": 57,
    "name": "Canvas Carpenter Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 899,
    "mrp": 2299,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Rust",
        "hex": "#9E3B2B"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Cargo Shorts"
  },
  {
    "id": 58,
    "name": "Cuffed Tech-Twill Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 799,
    "mrp": 1999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Joggers"
  },
  {
    "id": 59,
    "name": "Garment-Dyed Field Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 949,
    "mrp": 2399,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Sage",
        "hex": "#8B9D83"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "28": 3,
      "30": 5,
      "32": 4,
      "34": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Cargo Pants"
  },
  {
    "id": 60,
    "name": "Heavy Moleskin Surplus Cargos",
    "cat": "Cargos",
    "audience": "Men",
    "price": 1149,
    "mrp": 2899,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "28": 0,
      "30": 0,
      "32": 0,
      "34": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/cargos.jpg",
    "fabric": "Cotton ripstop & heavy twill",
    "desc": "Multi-pocket utility cargos from surplus outerwear factories.",
    "subcat": "Joggers"
  },
  {
    "id": 61,
    "name": "Colour-Block Track Blouson",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1299,
    "mrp": 3999,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Varsity"
  },
  {
    "id": 62,
    "name": "Washed Boxy Denim Trucker",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1399,
    "mrp": 3499,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Denim"
  },
  {
    "id": 63,
    "name": "Matte Nylon Flight Bomber",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1499,
    "mrp": 3999,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Bomber"
  },
  {
    "id": 64,
    "name": "Canvas Chore Work Jacket",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1249,
    "mrp": 3299,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Denim"
  },
  {
    "id": 65,
    "name": "Lightweight Ripstop Windbreaker",
    "cat": "Jackets",
    "audience": "Men",
    "price": 999,
    "mrp": 2599,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Bomber"
  },
  {
    "id": 66,
    "name": "Sherpa-Collar Corduroy Jacket",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1599,
    "mrp": 4199,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Rust",
        "hex": "#9E3B2B"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1548883354-94bcfe321cbb?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Denim"
  },
  {
    "id": 67,
    "name": "Cropped Coach Snap Jacket",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1199,
    "mrp": 2999,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1548883354-94bcfe321cbb?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1571867424485-369464ed33cc?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Varsity"
  },
  {
    "id": 68,
    "name": "Quilted Liner Surplus Jacket",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1349,
    "mrp": 3499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1571867424485-369464ed33cc?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Puffer"
  },
  {
    "id": 69,
    "name": "Two-Tone Varsity Shell",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1449,
    "mrp": 3799,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 2,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Varsity"
  },
  {
    "id": 70,
    "name": "Weatherproof Anorak Pullover",
    "cat": "Jackets",
    "audience": "Men",
    "price": 1299,
    "mrp": 3299,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      }
    ],
    "sizes": {
      "S": 0,
      "M": 0,
      "L": 0,
      "XL": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/jackets.jpg",
    "fabric": "Water-repellent nylon / heavyweight cotton canvas",
    "desc": "Limited-batch outer layers priced well below original retail.",
    "subcat": "Puffer"
  },
  {
    "id": 71,
    "name": "Low-Top Court Leather Sneakers",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 999,
    "mrp": 2999,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Sneakers"
  },
  {
    "id": 72,
    "name": "Retro Suede Runner Trainers",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 1199,
    "mrp": 3499,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Sneakers"
  },
  {
    "id": 73,
    "name": "Heavy Canvas High-Tops",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 799,
    "mrp": 1999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Boots"
  },
  {
    "id": 74,
    "name": "Chunky Cupsole Street Sneakers",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 1299,
    "mrp": 3599,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Sneakers"
  },
  {
    "id": 75,
    "name": "Vulcanised Skate Slip-Ons",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 699,
    "mrp": 1799,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Slides"
  },
  {
    "id": 76,
    "name": "Contrast Heel Leather Trainers",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 1099,
    "mrp": 2999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Sneakers"
  },
  {
    "id": 77,
    "name": "Perforated Court Low Sneakers",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 949,
    "mrp": 2499,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Sneakers"
  },
  {
    "id": 78,
    "name": "Ripstop Trail Urban Runners",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 1349,
    "mrp": 3499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Boots"
  },
  {
    "id": 79,
    "name": "Minimalist Gum-Sole Plimsolls",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 749,
    "mrp": 1899,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "7": 3,
      "8": 4,
      "9": 4,
      "10": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Slides"
  },
  {
    "id": 80,
    "name": "Export Sample Monochrome Kicks",
    "cat": "Footwear",
    "audience": "Unisex",
    "price": 1199,
    "mrp": 3199,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "7": 0,
      "8": 0,
      "9": 0,
      "10": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/footwear.jpg",
    "fabric": "Leather / canvas upper with vulcanised rubber sole",
    "desc": "Sample & overstock pairs inspected for clean everyday wear.",
    "subcat": "Sneakers"
  },
  {
    "id": 81,
    "name": "Six-Panel Corduroy Cap",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 299,
    "mrp": 799,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Caps"
  },
  {
    "id": 82,
    "name": "Washed Cotton Dad Cap",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 249,
    "mrp": 699,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Caps"
  },
  {
    "id": 83,
    "name": "Acetate Square Street Sunglasses",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 449,
    "mrp": 1299,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Jewellery"
  },
  {
    "id": 84,
    "name": "Webbing Utility Buckle Belt",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 349,
    "mrp": 899,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1556306535-0f09a537f0a3?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Belts"
  },
  {
    "id": 85,
    "name": "Ribbed Fisherman Beanie",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 299,
    "mrp": 799,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1556306535-0f09a537f0a3?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Caps"
  },
  {
    "id": 86,
    "name": "Minimalist Analog Field Watch",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 899,
    "mrp": 2499,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Jewellery"
  },
  {
    "id": 87,
    "name": "Polarised Metal Aviator Shades",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 499,
    "mrp": 1499,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Jewellery"
  },
  {
    "id": 88,
    "name": "Heavyweight Crew Socks (3-Pack)",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 299,
    "mrp": 699,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Belts"
  },
  {
    "id": 89,
    "name": "Bucket Hat in Ripstop Twill",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 399,
    "mrp": 999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "Free": 8
    },
    "imgs": [
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Caps"
  },
  {
    "id": 90,
    "name": "Leatherette Cardholder Wallet",
    "cat": "Accessories",
    "audience": "Unisex",
    "price": 349,
    "mrp": 899,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "Free": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/accessories.jpg",
    "fabric": "100% cotton twill / brushed metal hardware",
    "desc": "Small-batch surplus caps, eyewear, and everyday add-ons.",
    "subcat": "Wallets"
  },
  {
    "id": 91,
    "name": "Belted Poplin Shirt Dress",
    "cat": "Dresses",
    "audience": "Women",
    "price": 899,
    "mrp": 2499,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Shirt Dress"
  },
  {
    "id": 92,
    "name": "Relaxed Linen-Blend Midi Dress",
    "cat": "Dresses",
    "audience": "Women",
    "price": 999,
    "mrp": 2799,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Casual"
  },
  {
    "id": 93,
    "name": "Rib-Knit Bodycon Tank Dress",
    "cat": "Dresses",
    "audience": "Women",
    "price": 699,
    "mrp": 1799,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Party"
  },
  {
    "id": 94,
    "name": "Tiered Cotton Summer Sundress",
    "cat": "Dresses",
    "audience": "Women",
    "price": 849,
    "mrp": 2299,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Casual"
  },
  {
    "id": 95,
    "name": "Utility Cargo Mini Shirt Dress",
    "cat": "Dresses",
    "audience": "Women",
    "price": 949,
    "mrp": 2499,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Shirt Dress"
  },
  {
    "id": 96,
    "name": "Wrap Front A-Line Midi Dress",
    "cat": "Dresses",
    "audience": "Women",
    "price": 899,
    "mrp": 2399,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1612336307429-8a898d10e223?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Casual"
  },
  {
    "id": 97,
    "name": "Oversized Tee Street Dress",
    "cat": "Dresses",
    "audience": "Women",
    "price": 599,
    "mrp": 1499,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1612336307429-8a898d10e223?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Casual"
  },
  {
    "id": 98,
    "name": "Square-Neck Smocked Day Dress",
    "cat": "Dresses",
    "audience": "Women",
    "price": 799,
    "mrp": 2199,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Sage",
        "hex": "#8B9D83"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Casual"
  },
  {
    "id": 99,
    "name": "Denim Button-Front Pinafore",
    "cat": "Dresses",
    "audience": "Women",
    "price": 1049,
    "mrp": 2699,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 4,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Shirt Dress"
  },
  {
    "id": 100,
    "name": "Pleated Slip Evening Midi",
    "cat": "Dresses",
    "audience": "Women",
    "price": 1099,
    "mrp": 2999,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 0,
      "M": 0,
      "L": 0,
      "XL": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "products/dresses.jpg",
    "fabric": "100% crisp cotton poplin / viscose crepe",
    "desc": "End-of-line contemporary dresses tailored for warm weather.",
    "subcat": "Party"
  },
  {
    "id": 101,
    "name": "Ribbed Knit Crop Top",
    "cat": "Tops",
    "audience": "Women",
    "price": 399,
    "mrp": 1199,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Crop"
  },
  {
    "id": 102,
    "name": "Boxy Cropped Street Tee",
    "cat": "Tops",
    "audience": "Women",
    "price": 429,
    "mrp": 999,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Crop"
  },
  {
    "id": 103,
    "name": "Wrap-Tie Cotton Poplin Blouse",
    "cat": "Tops",
    "audience": "Women",
    "price": 549,
    "mrp": 1499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Blouse"
  },
  {
    "id": 104,
    "name": "Seamless Mock-Neck Tank",
    "cat": "Tops",
    "audience": "Women",
    "price": 349,
    "mrp": 899,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1564257631407-4deb1f99d992?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Tank"
  },
  {
    "id": 105,
    "name": "Drop-Shoulder Cropped Hoodie Top",
    "cat": "Tops",
    "audience": "Women",
    "price": 649,
    "mrp": 1699,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1564257631407-4deb1f99d992?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Crop"
  },
  {
    "id": 106,
    "name": "Racerback Ribbed Vest",
    "cat": "Tops",
    "audience": "Women",
    "price": 299,
    "mrp": 799,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Tank"
  },
  {
    "id": 107,
    "name": "Balloon-Sleeve Peasant Top",
    "cat": "Tops",
    "audience": "Women",
    "price": 599,
    "mrp": 1599,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Blouse"
  },
  {
    "id": 108,
    "name": "Asymmetric One-Shoulder Knit",
    "cat": "Tops",
    "audience": "Women",
    "price": 479,
    "mrp": 1299,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Tank"
  },
  {
    "id": 109,
    "name": "Relaxed Linen Button Crop",
    "cat": "Tops",
    "audience": "Women",
    "price": 549,
    "mrp": 1499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      }
    ],
    "sizes": {
      "S": 4,
      "M": 5,
      "L": 4,
      "XL": 2
    },
    "imgs": [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Crop"
  },
  {
    "id": 110,
    "name": "Structured Corset Seam Top",
    "cat": "Tops",
    "audience": "Women",
    "price": 699,
    "mrp": 1899,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 0,
      "M": 0,
      "L": 0,
      "XL": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/tops.jpg",
    "fabric": "95% cotton, 5% elastane rib knit",
    "desc": "Everyday layering tops and cropped silhouettes from surplus runs.",
    "subcat": "Blouse"
  },
  {
    "id": 111,
    "name": "Mandarin-Collar Cotton Kurta",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 699,
    "mrp": 1799,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Kurta"
  },
  {
    "id": 112,
    "name": "Textured Khadi Straight Kurta",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 749,
    "mrp": 1999,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Kurta"
  },
  {
    "id": 113,
    "name": "Embroidered Festive Kurta Set",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 1299,
    "mrp": 3499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1610189012906-4c0aa9b9781e?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Co-ord Set"
  },
  {
    "id": 114,
    "name": "Printed Cotton A-Line Kurti",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 599,
    "mrp": 1499,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1610189012906-4c0aa9b9781e?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1595341888016-a392ef81b7de?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Kurta"
  },
  {
    "id": 115,
    "name": "Short Linen Pathani Kurta",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 799,
    "mrp": 2199,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1595341888016-a392ef81b7de?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Kurta"
  },
  {
    "id": 116,
    "name": "Chanderi Blend Festive Tunic",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 949,
    "mrp": 2599,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Sage",
        "hex": "#8B9D83"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Kurta"
  },
  {
    "id": 117,
    "name": "Bandhgala Sleeveless Nehru Jacket",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 1199,
    "mrp": 3299,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Co-ord Set"
  },
  {
    "id": 118,
    "name": "Relaxed Ethnic Co-ord Kurta",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 899,
    "mrp": 2399,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Co-ord Set"
  },
  {
    "id": 119,
    "name": "Indigo Block-Print Straight Kurta",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 649,
    "mrp": 1699,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "S": 3,
      "M": 5,
      "L": 4,
      "XL": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1610189012906-4c0aa9b9781e?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Kurta"
  },
  {
    "id": 120,
    "name": "Zari-Trim Surplus Festive Set",
    "cat": "Ethnic",
    "audience": "Unisex",
    "price": 1399,
    "mrp": 3799,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      }
    ],
    "sizes": {
      "S": 0,
      "M": 0,
      "L": 0,
      "XL": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1610189012906-4c0aa9b9781e?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1595341888016-a392ef81b7de?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/ethnic.jpg",
    "fabric": "100% handloom cotton / chanderi blend",
    "desc": "Festive and everyday Indian kurtas & sets at surplus value.",
    "subcat": "Co-ord Set"
  },
  {
    "id": 121,
    "name": "Structured Two-Tone Canvas Tote",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 899,
    "mrp": 2499,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Tote"
  },
  {
    "id": 122,
    "name": "Urban 22L Laptop Backpack",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 1199,
    "mrp": 2999,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Backpack"
  },
  {
    "id": 123,
    "name": "Heavy 16 oz Everyday Tote",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 449,
    "mrp": 1199,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1605733513597-a8f8341084e6?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Tote"
  },
  {
    "id": 124,
    "name": "Nylon Street Crossbody Sling",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 599,
    "mrp": 1599,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Olive",
        "hex": "#556347"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1605733513597-a8f8341084e6?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Sling"
  },
  {
    "id": 125,
    "name": "Pebbled Leatherette Shoulder Bag",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 999,
    "mrp": 2799,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Sling"
  },
  {
    "id": 126,
    "name": "Ripstop Weekender Duffel",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 1399,
    "mrp": 3499,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Backpack"
  },
  {
    "id": 127,
    "name": "Minimalist Messenger Satchel",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 849,
    "mrp": 2199,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Sling"
  },
  {
    "id": 128,
    "name": "Compact Zip Utility Pouch",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 399,
    "mrp": 999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Sling"
  },
  {
    "id": 129,
    "name": "Quilted Puffer Carryall Tote",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 799,
    "mrp": 1999,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Black",
        "hex": "#141414"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      }
    ],
    "sizes": {
      "Free": 6
    },
    "imgs": [
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Tote"
  },
  {
    "id": 130,
    "name": "Roll-Top Commuter Pack",
    "cat": "Bags",
    "audience": "Unisex",
    "price": 1299,
    "mrp": 3299,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "Free": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1605733513597-a8f8341084e6?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/bags.jpg",
    "fabric": "16 oz cotton canvas / water-resistant nylon",
    "desc": "Durable daily totes, backpacks, and crossbodies from export overstock.",
    "subcat": "Backpack"
  },
  {
    "id": 131,
    "name": "Junior Colour-Block Jersey Tee",
    "cat": "Kids",
    "audience": "Kids",
    "price": 299,
    "mrp": 799,
    "drop": true,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Boys"
  },
  {
    "id": 132,
    "name": "Kids Soft Fleece Zip Hoodie",
    "cat": "Kids",
    "audience": "Kids",
    "price": 549,
    "mrp": 1399,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Navy",
        "hex": "#1D2B44"
      },
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Boys"
  },
  {
    "id": 133,
    "name": "Everyday Cotton Cargo Joggers",
    "cat": "Kids",
    "audience": "Kids",
    "price": 499,
    "mrp": 1199,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Olive",
        "hex": "#556347"
      },
      {
        "name": "Charcoal",
        "hex": "#3B3B3B"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Boys"
  },
  {
    "id": 134,
    "name": "Junior Denim Utility Dungarees",
    "cat": "Kids",
    "audience": "Kids",
    "price": 699,
    "mrp": 1799,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      },
      {
        "name": "Stone",
        "hex": "#CFC8BC"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1540479859555-17af45c78602?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Girls"
  },
  {
    "id": 135,
    "name": "Kids Graphic Loopback Sweatshirt",
    "cat": "Kids",
    "audience": "Kids",
    "price": 449,
    "mrp": 1099,
    "drop": true,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Sage",
        "hex": "#8B9D83"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1540479859555-17af45c78602?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Boys"
  },
  {
    "id": 136,
    "name": "Festive Cotton Kurta Pyjama",
    "cat": "Kids",
    "audience": "Kids",
    "price": 599,
    "mrp": 1599,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Maroon",
        "hex": "#6B1D28"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Boys"
  },
  {
    "id": 137,
    "name": "Girls Poplin Smocked Sundress",
    "cat": "Kids",
    "audience": "Kids",
    "price": 499,
    "mrp": 1299,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Sage",
        "hex": "#8B9D83"
      },
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Girls"
  },
  {
    "id": 138,
    "name": "Kids Relaxed Chino Shorts",
    "cat": "Kids",
    "audience": "Kids",
    "price": 349,
    "mrp": 899,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Sand",
        "hex": "#D8C6A8"
      },
      {
        "name": "Navy",
        "hex": "#1D2B44"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Boys"
  },
  {
    "id": 139,
    "name": "Junior Striped Oxford Shirt",
    "cat": "Kids",
    "audience": "Kids",
    "price": 449,
    "mrp": 1199,
    "drop": false,
    "trend": false,
    "demo": true,
    "colors": [
      {
        "name": "Off-White",
        "hex": "#F2EFE9"
      },
      {
        "name": "Indigo",
        "hex": "#2F4A73"
      }
    ],
    "sizes": {
      "4Y": 3,
      "6Y": 4,
      "8Y": 4,
      "10Y": 3
    },
    "imgs": [
      "https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Boys"
  },
  {
    "id": 140,
    "name": "Kids Lightweight Track Jacket",
    "cat": "Kids",
    "audience": "Kids",
    "price": 649,
    "mrp": 1699,
    "drop": false,
    "trend": true,
    "demo": true,
    "colors": [
      {
        "name": "Crimson",
        "hex": "#C41C26"
      },
      {
        "name": "Black",
        "hex": "#141414"
      }
    ],
    "sizes": {
      "4Y": 0,
      "6Y": 0,
      "8Y": 0,
      "10Y": 0
    },
    "imgs": [
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=700&q=80",
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=700&q=80"
    ],
    "fallback": "collections/kids.jpg",
    "fabric": "100% soft combed cotton",
    "desc": "Play-ready kids surplus tees, hoodies, and sets priced gently.",
    "subcat": "Girls"
  }
];
