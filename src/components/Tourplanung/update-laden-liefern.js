// This script modifies the activity rows to only use card fields
const updateLadenLiefernRows = () => {
  // Laden activity row
  const ladenActivityContent = document.querySelector('.laden-activity .activity-content');
  if (ladenActivityContent) {
    const detailRows = ladenActivityContent.querySelectorAll('.detail-row');
    detailRows.forEach(row => {
      const valueDiv = row.querySelector('.detail-value');
      if (valueDiv) {
        const text = valueDiv.textContent;
        // Remove fallback to direct tourstrecke fields
        valueDiv.textContent = text.replace(/\|\| strecke\.(waren|temperatur_anforderungen|menge|gewicht|verpackungsart) \|\| '-'/g, '');
      }
    });
  }

  // Liefern activity row
  const liefernActivityContent = document.querySelector('.liefern-activity .activity-content');
  if (liefernActivityContent) {
    const detailRows = liefernActivityContent.querySelectorAll('.detail-row');
    detailRows.forEach(row => {
      const valueDiv = row.querySelector('.detail-value');
      if (valueDiv) {
        const text = valueDiv.textContent;
        // Remove fallback to direct tourstrecke fields
        valueDiv.textContent = text.replace(/\|\| strecke\.(waren|temperatur_anforderungen|menge|gewicht|verpackungsart) \|\| '-'/g, '');
      }
    });
  }
};

// Run the update
updateLadenLiefernRows();
