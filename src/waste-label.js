export async function labelWasteEntities(hass, entries) {
  if (!entries.length) return;
  const labels = await hass.callWS({ type: "config/label_registry/list" });
  const label = labels.find(item => item.name.toLowerCase() === "hacasa")
    || await hass.callWS({ type: "config/label_registry/create", name: "HaCasa" });
  for (const entry of entries) {
    const current = entry.labels || [];
    if (!current.includes(label.label_id)) {
      await hass.callWS({ type: "config/entity_registry/update", entity_id: entry.entity_id,
        labels: [...current, label.label_id] });
    }
  }
}
