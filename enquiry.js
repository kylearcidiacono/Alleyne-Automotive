import { firstVehicleYear, formatVehicle, latestVehicleYear, readVehicle } from './enquiry-details.mjs';

function setupGuidedEnquiry(form, onSendStep) {
  const steps = [...form.querySelectorAll('.enquiry-step')];
  const back = document.getElementById('enquiry-back');
  const next = document.getElementById('enquiry-next');
  const progress = document.getElementById('enquiry-progress');
  const lastStep = steps.length - 1;
  let activeStep = 0;
  const showStep = (index, focus = true) => {
    activeStep = index;
    steps.forEach((step, position) => { step.hidden = position !== index; });
    back.hidden = index === 0;
    next.hidden = index === lastStep;
    progress.textContent = `Question ${index + 1} of ${steps.length}`;
    if (focus) {
      const legend = steps[index].querySelector('legend');
      legend.tabIndex = -1;
      legend.focus();
    }
    if (index === lastStep) onSendStep();
  };

  const invalidIn = step => [...step.elements].find(field => !field.validity.valid);
  const advance = () => {
    const invalid = invalidIn(steps[activeStep]);
    if (invalid) {
      invalid.reportValidity();
    } else {
      showStep(activeStep + 1);
    }
  };

  form.noValidate = true;
  showStep(0, false);
  next.addEventListener('click', advance);
  back.addEventListener('click', () => showStep(activeStep - 1));
  form.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && event.target.matches('input') && activeStep < lastStep) {
      event.preventDefault();
      advance();
    }
  });

  return () => {
    if (activeStep < lastStep) {
      advance();
      return false;
    }
    const invalidStep = steps.findIndex(invalidIn);
    if (invalidStep === -1) return true;
    showStep(invalidStep, false);
    invalidIn(steps[invalidStep]).reportValidity();
    return false;
  };
}

function setupVehicleFields(form) {
  const intent = form.elements.intent;
  const year = form.elements.year;
  for (let value = latestVehicleYear(); value >= firstVehicleYear; value--) {
    year.add(new Option(String(value)));
  }

  const choices = [...form.querySelectorAll('[data-unspecified]')];
  const buttons = [...form.querySelectorAll('[data-answer-for]')];
  const update = () => {
    const label = intent.value && intent.value !== 'Buy or source a car' ? 'Not sure' : 'No preference';
    choices.forEach(option => { option.textContent = label; });
    buttons.forEach(button => {
      const field = form.elements[button.dataset.answerFor];
      if (['No preference', 'Not sure'].includes(field.value)) field.value = label;
      button.textContent = label;
    });
  };

  intent.addEventListener('change', update);
  buttons.forEach(button => button.addEventListener('click', () => {
    const field = form.elements[button.dataset.answerFor];
    field.value = button.textContent;
    field.focus();
  }));
  update();
  return update;
}

const form = document.getElementById('enquiry-form');
if (form) {
  const status = document.getElementById('form-status');
  const updateVehicleFields = setupVehicleFields(form);
  const button = form.querySelector('button[value="email"]');
  const preference = document.getElementById('contact-preference');
  const phone = document.getElementById('phone');
  const updatePhone = () => { phone.required = preference.value === 'phone'; };
  preference.addEventListener('change', updatePhone);
  updatePhone();
  let widget;
  let siteKey;

  const renderProtection = () => {
    if (!siteKey || widget !== undefined || !window.turnstile) return;
    widget = window.turnstile.render('#turnstile', {
      sitekey: siteKey,
      size: form.clientWidth < 300 ? 'compact' : 'normal'
    });
  };

  const unavailable = () => {
    status.textContent = 'Sending by email is currently unavailable. You can still use WhatsApp or contact us directly.';
    button.disabled = true;
  };
  let protectionRequested = false;
  const startProtection = () => {
    if (protectionRequested) return;
    protectionRequested = true;
    fetch('/api/enquiry/config').then(r => r.ok ? r.json() : Promise.reject()).then(config => {
      if (!config.siteKey) return unavailable();
      siteKey = config.siteKey;
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload = renderProtection;
      script.onerror = unavailable;
      document.head.append(script);
    }).catch(unavailable);
  };
  const validateGuided = form.hasAttribute('data-guided')
    ? setupGuidedEnquiry(form, startProtection)
    : null;
  if (!validateGuided) startProtection();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (validateGuided && !validateGuided()) return;
    if (event.submitter && event.submitter.value === 'whatsapp') {
      const data = new FormData(form);
      const message = [
        'Hello Alleyne Automotive, I would like to make an enquiry.',
        '',
        `Name: ${data.get('name')}`,
        `Email: ${data.get('email')}`,
        `Phone: ${data.get('phone') || 'Not provided'}`,
        `Preferred contact: ${data.get('contact_preference') === 'phone' ? 'Phone' : 'Email'}`,
        '',
        formatVehicle(readVehicle(data))
      ].join('\n');
      window.open('https://wa.me/447497095845?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
      status.textContent = 'Review and send your message in WhatsApp.';
      return;
    }
    const token = widget !== undefined && window.turnstile.getResponse(widget);
    if (!token) { status.textContent = 'Please complete the spam protection check before sending.'; return; }
    button.disabled = true;
    status.textContent = 'Sending your enquiry...';
    try {
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      if (!response.ok) throw new Error('Delivery unavailable');
      form.reset();
      updateVehicleFields();
      updatePhone();
      status.textContent = 'Your enquiry has been sent. Thank you.';
    } catch { status.textContent = 'We could not confirm delivery. Please contact us directly before trying again.'; }
    finally { window.turnstile.reset(widget); button.disabled = false; }
  });
}
