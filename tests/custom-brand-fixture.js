export function registerBrandIcons(names = ["hue-go", "hue-play", "hue-lightstrip", "ikea-desk-lamp", "sonos-one"]) {
  const path = "M4 4h16v16H4z";
  window.customIcons = window.customIcons || {};
  window.customIconsets = window.customIconsets || {};
  const provider = {
    getIconList: async () => names.map(name => ({ name })),
    getIcon: async name => names.includes(name) ? { path, viewBox: "0 0 24 24" } : {},
  };
  window.customIcons.phu = provider;
  window.customIconsets.phu = provider.getIcon;
  if (!customElements.get("ha-icon")) customElements.define("ha-icon", class extends HTMLElement {
    static observedAttributes = ["icon"];
    constructor() { super(); this.attachShadow({ mode: "open" }); }
    connectedCallback() { this.renderIcon(); }
    attributeChangedCallback() { this.renderIcon(); }
    async renderIcon() {
      const value = this.getAttribute("icon") || "", [prefix, name] = value.split(":");
      const getIcon = window.customIcons?.[prefix]?.getIcon || window.customIconsets?.[prefix];
      const icon = getIcon ? await getIcon(name) : null;
      if (this.getAttribute("icon") !== value) return;
      this.shadowRoot.replaceChildren();
      if (!icon?.path) return;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", icon.viewBox);
      svg.setAttribute("style", "display:block;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);fill:currentColor");
      const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
      shape.setAttribute("d", icon.path);
      svg.append(shape);
      this.shadowRoot.append(svg);
    }
  });
  return provider;
}
