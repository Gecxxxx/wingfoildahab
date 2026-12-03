(() => {
  const form = document.getElementById('spring-form');

  form.addEventListener('submit', () => {
    const format = form.elements.format.value || 'Нужна помощь с выбором';
    const details = form.elements.details.value.trim();
    form.elements.service.value = ['Весенние каникулы в Дахабе', format, details]
      .filter(Boolean)
      .join(' · ');
  }, true);

  document.querySelectorAll('[data-format]').forEach(link => {
    link.addEventListener('click', () => {
      form.elements.format.value = link.dataset.format;
    });
  });

  form.hidden = false;
})();
