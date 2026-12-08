import { esc, q } from '../util.js';
import * as auth from '../auth.js';

export async function render(root) {
  const standalone = matchMedia('(display-mode: standalone)').matches;
  const s = await auth.current();

  const shell = (inner) => {
    root.innerHTML = `
      <div class="wrap">
        <h2>حسابي <span class="en">ACCOUNT</span></h2>
        ${inner}
        <div class="card">
          <b>التطبيق</b>
          <p><small>${standalone ? 'مفتوح كتطبيق على الشاشة الرئيسية.'
            : 'من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية» ويفتح ملو الشاشة من غير شريط.'}</small></p>
        </div>
        <div class="card">
          <b>البيانات</b>
          <p><small>الموقع بيحفظ آخر نسخة من الجداول والنتايج على الموبايل، فبيفتح من غير نت ويعرض اللي عنده، وبعدين بيحدّث نفسه.</small></p>
          <button class="btn ghost small" id="clr" type="button">مسح البيانات المحفوظة</button>
        </div>
      </div>`;
    q('#clr', root).onclick = () => {
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('ee3.')) localStorage.removeItem(k); } catch {}
      location.reload();
    };
  };

  if (s) {
    shell(`
      <div class="card">
        <div class="spread">
          <div><b>داخل كمنظّم</b><br><small>${esc(s.email)}</small></div>
          <button class="btn ghost small" id="out" type="button">خروج</button>
        </div>
        <p style="margin-bottom:0"><small>لوحة الإدارة (اعتماد النتايج ورفع صور اللاعبين) بتتبني على نفس الدخول ده في الخطوة الجاية.</small></p>
      </div>`);
    q('#out', root).onclick = () => { auth.signOut(); render(root); };
    return;
  }

  shell(`
    <div class="card">
      <b>دخول المنظّم</b>
      <form id="lf" style="margin-top:10px" novalidate>
        <input class="search" id="em" type="email" inputmode="email" autocomplete="username" placeholder="الإيميل" dir="ltr" style="margin-bottom:8px">
        <input class="search" id="pw" type="password" autocomplete="current-password" placeholder="الباسورد" dir="ltr">
        <button class="btn" id="go" type="submit" style="width:100%;margin-top:10px">دخول</button>
        <p id="msg" class="err" style="min-height:20px;margin:8px 0 0"><small></small></p>
      </form>
    </div>`);

  const form = q('#lf', root), msg = q('#msg small', root), go = q('#go', root);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const email = q('#em', root).value.trim(), pw = q('#pw', root).value;
    msg.textContent = '';
    if (!email || !pw) { msg.textContent = 'اكتب الإيميل والباسورد.'; return; }
    go.disabled = true; go.textContent = 'بنحقق…';
    try {
      await auth.signIn(email, pw);
      await render(root);
    } catch (err) {
      msg.textContent = err.message;
      go.disabled = false; go.textContent = 'دخول';
    }
  };
}
