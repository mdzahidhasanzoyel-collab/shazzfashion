export type FooterItem = {
  id: string
  label: string
  content?: string
  href?: string
  action?: string
}

export type FooterSection = {
  id: string
  title: string
  items: FooterItem[]
}

export type FooterContent = {
  brand: {
    name: string
    description: string
  }
  sections: FooterSection[]
  copyright: string
}

export const DEFAULT_FOOTER_CONTENT: FooterContent = {
  brand: {
    name: "Shazz Fashion",
    description: "All types of clothing · Wholesale & Retail",
  },
  sections: [
    {
      id: "about-us",
      title: "About Us",
      items: [
        { id: "about", label: "About Us", href: "/#about" },
        { id: "contact", label: "Contact" },
        { id: "career", label: "Career" },
      ],
    },
    {
      id: "customer-service",
      title: "Customer Service",
      items: [
        { id: "delivery-policy", label: "Delivery Policy" },
        { id: "return-policy", label: "Return Policy" },
        { id: "exchange-refund", label: "Exchange & Refund Policy" },
      ],
    },
    {
      id: "shopping",
      title: "Shopping",
      items: [
        { id: "account", label: "Account", action: "account" },
        { id: "cart", label: "Cart", action: "bag" },
        { id: "wholesale", label: "Wholesale", href: "/#catalogue" },
      ],
    },
    {
      id: "location",
      title: "Location",
      items: [
        { id: "address", label: "Address", content: "Coming soon" },
        { id: "location-info", label: "Location", content: "Coming soon" },
      ],
    },
  ],
  copyright: "© {year} SHAZZ. All rights reserved.",
}
