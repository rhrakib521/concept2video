// Small HTML mock-ups of the Periscale screens (shown inside k.device frames).
export const BLUE = '#2563eb';
const row = (l, r = '', icon = '') => `<div class="ui-row">${icon ? `<span style="font-size:1.3em">${icon}</span>` : ''}<span>${l}</span>${r ? `<span class="p">${r}</span>` : ''}</div>`;
export const ui = {
  site: () => `<div class="ui-bar"><span>Rafi's Kitchen</span><span>☰</span></div>
    <div style="height:240px;background:linear-gradient(135deg,#ffb02e,#ff7b54);display:flex;align-items:center;justify-content:center;font-size:150px">🍛</div>
    ${row('Open today · 12 – 11 PM', '', '🕒')}${row('Menu · Photos · Location', '', '📍')}<div class="ui-btn" style="background:${BLUE}">Order online</div>`,
  menu: () => `<div class="ui-bar"><span>Menu</span><span>🛒 2</span></div>
    ${row('Chicken Biryani', 'Tk 320', '🍛')}${row('Beef Tehari', 'Tk 280', '🥘')}${row('Chicken Roast', 'Tk 250', '🍗')}${row('Mango Lassi', 'Tk 120', '🥤')}`,
  cart: () => `<div class="ui-bar"><span>Your order</span><span>✓</span></div>
    ${row('Chicken Biryani × 1', 'Tk 320', '🍛')}${row('Mango Lassi × 2', 'Tk 240', '🥤')}${row('Total', 'Tk 560')}<div class="ui-btn">Place order</div>`,
  table: () => `<div class="ui-bar"><span>Table 7 · Round 1</span><span>👥 4</span></div>
    ${row('Chicken Biryani × 2', 'Tk 640', '🍛')}<div class="ui-row" style="margin-left:2.2em;color:#16a34a">+ Extra raita</div>${row('Borhani × 4', 'Tk 320', '🥛')}<div class="ui-btn" style="background:${BLUE}">Send to kitchen →</div>`,
  kitchen: () => `<div class="ui-bar"><span>Kitchen</span><span>Fri 8:42 PM</span></div><div class="ui-cols">
    <div class="ui-col"><h4 style="color:#2563eb">CONFIRMED</h4><div class="ui-tk">Table 7 · Biryani × 2</div><div class="ui-tk">Online #142</div><div class="ui-tk">Table 2 · Tehari</div></div>
    <div class="ui-col"><h4 style="color:#d97706">PREPARING</h4><div class="ui-tk">Table 3 · Roast</div><div class="ui-tk">Online #139</div></div>
    <div class="ui-col"><h4 style="color:#16a34a">READY</h4><div class="ui-tk" style="border-color:#86efac">Table 1 · Lassi × 3</div></div></div>`,
  pos: () => `<div class="ui-bar"><span>Counter · Online #142</span><span class="ui-tag" style="background:#fde68a;color:#2a2140">Takeaway</span></div>
    ${row('Chicken Biryani × 1', 'Tk 320', '🍛')}${row('Mango Lassi × 2', 'Tk 240', '🥤')}${row('Total', 'Tk 560')}
    ${row('Cash received', 'Tk 1,000', '💵')}<div class="ui-row" style="background:#dcfce7;border-color:#86efac;font-size:1.15em">Change <span class="p" style="color:#16a34a">Tk 440</span></div>`,
  soldout: () => `<div class="ui-bar"><span>Menu manager</span><span>⚙</span></div>
    ${row('Chicken Biryani', 'On', '🍛')}${row('Beef Tehari', 'On', '🥘')}<div class="ui-row" style="background:#fee2e2;border-color:#fca5a5">🍗 <span>Chicken Roast</span><span class="p" style="color:#dc2626">Sold out</span></div>${row('Mango Lassi', 'On', '🥤')}`,
  guest: () => `<div class="ui-bar"><span>Guest profile</span><span>⭐ Regular</span></div>
    <div style="display:flex;align-items:center;gap:.6em;padding:.7em .8em"><div style="width:2.6em;height:2.6em;border-radius:50%;background:#bfdbfe;display:flex;align-items:center;justify-content:center;font-size:1.3em">👤</div><div><div style="font-weight:800;font-size:1.1em">Arif Hasan</div><div style="color:#6b7280">14 visits · since March</div></div></div>
    ${row('Favourite: Beef Tehari', '', '❤️')}${row('Last order: Oct 31', 'Tk 840', '🧾')}${row('Note: extra spicy', '', '🌶️')}`,
  inbox: () => `<div class="ui-bar"><span>Inbox · 3 channels</span><span>💬</span></div>
    <div class="ui-msg in">Is the chicken roast available tonight?</div>
    <div class="ui-msg out">Sorry, it's sold out tonight 😔 Our beef tehari is ready now. Want to order?</div>
    <div class="ui-msg in">Yes please, one!</div>`,
};
