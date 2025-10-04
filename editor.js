;(() => {
  function $(id) { return document.getElementById(id); }

  function getSelectedSize() {
    const value = $('sizeSelect').value;
    if (value === 'eu') return { widthIn: 85 / 25.4, heightIn: 55 / 25.4 };
    if (value === 'square') return { widthIn: 2.5, heightIn: 2.5 };
    return { widthIn: 3.5, heightIn: 2.0 };
  }

  function wireInputs() {
    const fields = [
      ['templateSelect', 'template'],
      ['nameInput', 'name'],
      ['titleInput', 'title'],
      ['companyInput', 'company'],
      ['phoneInput', 'phone'],
      ['emailInput', 'email'],
      ['websiteInput', 'website'],
      ['addressInput', 'address'],
      ['fontSelect', 'fontFamily'],
      ['primaryColor', 'primaryColor'],
      ['accentColor', 'accentColor'],
      ['backgroundColor', 'backgroundColor'],
      ['textColor', 'textColor']
    ];

    for (const [id, key] of fields) {
      const el = $(id);
      el.addEventListener('input', () => {
        CardApp.setState({ [key]: el.value });
      });
    }

    $('sizeSelect').addEventListener('change', () => {
      CardApp.setState({ size: getSelectedSize() });
    });
    $('bleedCheckbox').addEventListener('change', () => {
      CardApp.setState({ includeBleed: $('bleedCheckbox').checked });
    });
    $('safeAreaCheckbox').addEventListener('change', () => {
      CardApp.setState({ showSafeArea: $('safeAreaCheckbox').checked });
    });

    $('logoInput').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      await CardApp.setLogoFromFile(file);
    });

    $('downloadPngBtn').addEventListener('click', () => CardApp.exportPNG());
    $('downloadPdfBtn').addEventListener('click', () => CardApp.exportPDF());
    $('resetBtn').addEventListener('click', () => {
      // Reset form controls to defaults
      $('templateSelect').value = 'minimal';
      $('nameInput').value = '';
      $('titleInput').value = '';
      $('companyInput').value = '';
      $('phoneInput').value = '';
      $('emailInput').value = '';
      $('websiteInput').value = '';
      $('addressInput').value = '';
      $('fontSelect').value = 'Inter';
      $('primaryColor').value = '#1a202c';
      $('accentColor').value = '#2b6cb0';
      $('backgroundColor').value = '#ffffff';
      $('textColor').value = '#1a202c';
      $('sizeSelect').value = 'us';
      $('bleedCheckbox').checked = true;
      $('safeAreaCheckbox').checked = true;
      $('logoInput').value = '';
      CardApp.reset();
    });
  }

  function init() {
    const canvas = document.getElementById('previewCanvas');
    CardApp.restoreSavedState();
    CardApp.initPreview(canvas);
    wireInputs();
    // Initialize control values from state
    const s = CardApp.state;
    $('templateSelect').value = s.template;
    $('nameInput').value = s.name;
    $('titleInput').value = s.title;
    $('companyInput').value = s.company;
    $('phoneInput').value = s.phone;
    $('emailInput').value = s.email;
    $('websiteInput').value = s.website;
    $('addressInput').value = s.address;
    $('fontSelect').value = s.fontFamily;
    $('primaryColor').value = s.primaryColor;
    $('accentColor').value = s.accentColor;
    $('backgroundColor').value = s.backgroundColor;
    $('textColor').value = s.textColor;
    // Size mapping: select closest option
    let sizeKey = 'us';
    if (Math.abs(s.size.widthIn - 85 / 25.4) < 0.02) sizeKey = 'eu';
    if (Math.abs(s.size.widthIn - 2.5) < 0.02 && Math.abs(s.size.heightIn - 2.5) < 0.02) sizeKey = 'square';
    $('sizeSelect').value = sizeKey;
    $('bleedCheckbox').checked = s.includeBleed;
    $('safeAreaCheckbox').checked = s.showSafeArea;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
