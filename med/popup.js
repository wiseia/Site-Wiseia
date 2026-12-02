/* WISEIA Med: pop-up de captura (texto aprovado pelo Ricardo em 02/12/2026 15h25).
   Envia para https://med.wiseia.com.br/api/leads (PEDIDO_1334). Aparece 1 vez a cada 7 dias,
   depois de 25 s ou de metade da página; fecha no X, no fundo e com Esc; no celular ocupa a parte de baixo. */
(function () {
  'use strict';
  var CHAVE = 'wiseiaMedPopup', DIAS = 7, ESPERA_MS = 25000;
  var CONSENT = 'Aceito receber contato da WISEIA Med sobre o produto. Posso pedir para sair quando quiser.';
  var agora = Date.now();
  function ler() { try { return parseInt(localStorage.getItem(CHAVE) || '0', 10) || 0; } catch (e) { return 0; } }
  function gravar() { try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) {} }
  var teste = new URLSearchParams(location.search).get('popup') === 'teste';
  if (!teste && agora - ler() < DIAS * 864e5) return;
  var mostrado = false, abertoEm = 0, ultimoFoco = null;

  var css = '' +
    '.wm-pop-fundo{position:fixed;inset:0;background:#1c1c1c59;z-index:60;display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .3s}' +
    '.wm-pop-fundo.on{opacity:1}' +
    '.wm-pop{position:relative;width:min(460px,100%);background:#f5f5f0;color:#1c1c1c;border:1px solid #d9d9d2;padding:34px 30px 28px;box-shadow:0 30px 60px -24px #1c1c1c40;font-family:Sarabun,system-ui,-apple-system,"Segoe UI",Arial,sans-serif;transform:translateY(12px);transition:transform .35s cubic-bezier(.16,1,.3,1)}' +
    '.wm-pop-fundo.on .wm-pop{transform:none}' +
    '.wm-pop:before{content:"";display:block;width:42px;height:3px;background:#d5f45b;margin-bottom:20px}' +
    '.wm-pop h2{font-size:28px;line-height:1.12;letter-spacing:-.04em;font-weight:600;margin:0 0 12px}' +
    '.wm-pop p{font-size:15px;line-height:1.6;color:#62625b;margin:0 0 20px}' +
    '.wm-pop label{display:block;font-size:12px;letter-spacing:.04em;color:#62625b;margin:0 0 6px}' +
    '.wm-pop input[type=text],.wm-pop input[type=email]{width:100%;min-height:46px;padding:10px 14px;border:1px solid #d9d9d2;background:#fff;font-size:15px;margin-bottom:14px;border-radius:0}' +
    '.wm-pop input:focus{outline:2px solid #286447;outline-offset:1px}' +
    '.wm-pop .wm-ok{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.5;color:#1c1c1c;letter-spacing:0;margin:4px 0 18px}' +
    '.wm-pop .wm-ok input{margin-top:3px;width:18px;height:18px;flex-shrink:0;accent-color:#286447}' +
    '.wm-pop .wm-ok a{color:#286447;text-decoration:underline;text-underline-offset:3px}' +
    '.wm-pop button[type=submit]{width:100%;min-height:50px;border:1px solid #1c1c1c;border-radius:100px;background:#1c1c1c;color:#fff;font-size:13px;font-weight:500;cursor:pointer;transition:background .3s,color .3s}' +
    '.wm-pop button[type=submit]:hover{background:#d5f45b;color:#1c1c1c}' +
    '.wm-pop button[disabled]{opacity:.6;cursor:wait}' +
    '.wm-pop .wm-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;background:transparent;font-size:24px;line-height:1;color:#62625b;cursor:pointer}' +
    '.wm-pop .wm-erro{color:#9b2c1f;font-size:13px;margin:-4px 0 12px;min-height:0}' +
    '.wm-pop .wm-site{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}' +
    '@media (max-width:640px){.wm-pop-fundo{align-items:flex-end;padding:0}.wm-pop{width:100%;padding:28px 22px 24px;border-left:0;border-right:0;border-bottom:0;transform:translateY(100%)}.wm-pop h2{font-size:24px}}';

  function montar() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var fundo = document.createElement('div');
    fundo.className = 'wm-pop-fundo';
    fundo.innerHTML =
      '<div class="wm-pop" role="dialog" aria-modal="true" aria-labelledby="wm-pop-t">' +
      '<button type="button" class="wm-x" aria-label="Fechar">×</button>' +
      '<div class="wm-corpo">' +
      '<h2 id="wm-pop-t">Quer ver o Otto no seu plantão?</h2>' +
      '<p>Deixe seu e-mail ou WhatsApp e a gente mostra como funciona, com um exemplo de plantão.</p>' +
      '<form novalidate>' +
      '<label for="wm-nome">Nome (opcional)</label><input type="text" id="wm-nome" name="nome" maxlength="120" autocomplete="name">' +
      '<label for="wm-contato">E-mail ou WhatsApp</label><input type="text" id="wm-contato" name="contato" maxlength="160" autocomplete="email" inputmode="email" required>' +
      '<input type="text" class="wm-site" name="site" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label class="wm-ok"><input type="checkbox" name="ok" required><span>' + CONSENT + ' <a href="/politica-de-privacidade.html" target="_blank" rel="noopener">Ver política de privacidade</a>.</span></label>' +
      '<div class="wm-erro" role="alert"></div>' +
      '<button type="submit">Quero conhecer</button>' +
      '</form></div></div>';
    document.body.appendChild(fundo);
    return fundo;
  }

  function abrir() {
    if (mostrado) return; mostrado = true; gravar();
    window.removeEventListener('scroll', aoRolar);
    var fundo = montar(), caixa = fundo.querySelector('.wm-pop'), form = fundo.querySelector('form');
    var erro = fundo.querySelector('.wm-erro'), botao = form.querySelector('button[type=submit]');
    ultimoFoco = document.activeElement; abertoEm = Date.now();
    requestAnimationFrame(function () { fundo.classList.add('on'); });
    setTimeout(function () { var c = fundo.querySelector('#wm-contato'); if (c && window.innerWidth > 640) c.focus(); }, 350);
    function fechar() {
      fundo.classList.remove('on'); document.removeEventListener('keydown', tecla);
      setTimeout(function () { fundo.remove(); if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus(); }, 300);
    }
    function tecla(e) { if (e.key === 'Escape') fechar(); }
    document.addEventListener('keydown', tecla);
    fundo.querySelector('.wm-x').addEventListener('click', fechar);
    fundo.addEventListener('click', function (e) { if (e.target === fundo) fechar(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault(); erro.textContent = '';
      var nome = form.nome.value.trim(), contato = form.contato.value.trim();
      var email = '', whats = '';
      if (contato.indexOf('@') > -1) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contato)) { erro.textContent = 'Confira o e-mail.'; return; }
        email = contato;
      } else {
        var dig = contato.replace(/\D/g, '');
        if (dig.length < 10 || dig.length > 13) { erro.textContent = 'Escreva um e-mail ou um WhatsApp com DDD.'; return; }
        whats = dig;
      }
      if (!form.ok.checked) { erro.textContent = 'Marque a caixa para a gente poder te escrever.'; return; }
      var t = Date.now() - abertoEm;
      var corpo = { nome: nome || undefined, origem: (teste ? 'teste-' : '') + 'popup-med', pagina: location.pathname,
        consentimento: true, consentimento_texto: CONSENT, t: t, site: form.site.value };
      if (email) corpo.email = email; if (whats) corpo.whatsapp = whats;
      function enviar() {
        botao.disabled = true;
        fetch('https://med.wiseia.com.br/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
          .then(function (r) {
            if (r.s === 200) {
              try { if (window.fbq) fbq('track', 'Lead', { content_name: 'popup' }); } catch (x) {}
              fundo.querySelector('.wm-corpo').innerHTML = '<h2 id="wm-pop-t">Recebido!</h2><p>Vamos te escrever por e-mail. Se preferir WhatsApp, é só dizer na resposta.</p>';
              setTimeout(fechar, 6000);
            } else if (r.s === 429) { erro.textContent = 'Muitas tentativas agora. Tente de novo mais tarde.'; botao.disabled = false; }
            else if (r.s === 400 && r.j && r.j.detalhes) { erro.textContent = [].concat(r.j.detalhes).join(' '); botao.disabled = false; }
            else { erro.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.'; botao.disabled = false; }
          })
          .catch(function () { erro.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.'; botao.disabled = false; });
      }
      if (t < 2600) setTimeout(enviar, 2600 - t); else enviar();
    });
    caixa.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = caixa.querySelectorAll('button,input:not(.wm-site),a[href]'); if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
  }

  function aoRolar() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h > 0 && window.scrollY / h >= 0.5) abrir();
  }
  if (teste) { setTimeout(abrir, 800); return; }
  setTimeout(abrir, ESPERA_MS);
  window.addEventListener('scroll', aoRolar, { passive: true });
})();
