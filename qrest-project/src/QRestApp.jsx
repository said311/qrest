import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { supabase } from "./supabaseClient";

const FONTS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');
@keyframes qrCardIn { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes qrBump { 0% { transform: scale(1); } 35% { transform: scale(1.22); } 100% { transform: scale(1); } }
@keyframes qrSteam { 0% { transform: translateY(0) scaleX(1); opacity: 0; } 20% { opacity: .8; } 100% { transform: translateY(-14px) scaleX(1.3); opacity: 0; } }
@keyframes qrSlideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
@keyframes qrFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes qrPulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(30,74,61,0.4); } 50% { box-shadow: 0 0 0 6px rgba(30,74,61,0); } }
@keyframes qrPop { 0% { transform: scale(0.7); opacity: 0; } 60% { transform: scale(1.06); opacity: 1; } 100% { transform: scale(1); } }
.qr-btn { transition: transform .12s ease, opacity .12s ease; }
.qr-btn:active { transform: scale(0.93); }
.qr-card { animation: qrCardIn .38s ease both; }
.qr-overlay { animation: qrFadeIn .2s ease both; }
.qr-drawer { animation: qrSlideUp .28s cubic-bezier(.22,.9,.36,1) both; }
.qr-cartbar { animation: qrSlideUp .3s cubic-bezier(.22,.9,.36,1) both; }
.qr-bump { animation: qrBump .32s ease; display: inline-block; }
`;

const COLORS = {
  ink: "#201C18",
  paper: "#F6EEDC",
  paper2: "#FBF6EC",
  gold: "#E3A23B",
  goldDeep: "#B5791F",
  pine: "#1E4A3D",
  pineDeep: "#123128",
  brick: "#B23B2E",
  plum: "#5C2A4D",
  teal: "#3E7C8C",
  pink: "#D46A8C",
  line: "#E4D6B8",
};

const CATS = [
  { id: "start", name: "Стартеры", grad: [COLORS.pine, COLORS.gold] },
  { id: "soup", name: "Супы", grad: [COLORS.brick, COLORS.gold] },
  { id: "hot", name: "Горячее", grad: [COLORS.ink, COLORS.pine] },
  { id: "burger", name: "Бургеры", grad: [COLORS.gold, COLORS.brick] },
  { id: "dessert", name: "Десерты", grad: [COLORS.plum, COLORS.gold] },
  { id: "drink", name: "Напитки", grad: [COLORS.teal, COLORS.pine] },
  { id: "kids", name: "Детское меню", grad: [COLORS.pink, COLORS.gold] },
];

// MENU больше не хардкодится — блюда загружаются из таблицы `menu_items` в Supabase
// (см. schema.sql). Ниже остаётся только статичная конфигурация, которая не хранится
// в базе: категории, зоны, тарифы, способы оплаты, шаги статуса заказа.

const ZONES = [
  { id: "hall", name: "Общий зал" },
  { id: "terrace", name: "Терраса" },
  { id: "vip", name: "VIP-кабинет" },
];

const TARIFFS = [
  { id: "biz", name: "Бизнес", desc: "Взрослая компания, без детской зоны", rate: 500 },
  { id: "family", name: "Семейный", desc: "Доступ в детскую игровую зону", rate: 300 },
];

const PAYMENTS = [
  { id: "card_arrival", name: "Картой при получении", icon: "ti-credit-card" },
  { id: "cash", name: "Наличными", icon: "ti-cash" },
  { id: "online", name: "Онлайн · Visa / Mastercard / Элсом", icon: "ti-device-mobile-dollar" },
];

const STEPS = ["Принят", "Готовится", "Подан"];

function fmt(n) {
  return n.toLocaleString("ru-RU") + " с";
}

function DishPhoto({ icon, grad, photoUrl, stopped, steamy }) {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "1",
        overflow: "hidden",
        background: photoUrl ? COLORS.paper2 : `radial-gradient(120% 120% at 30% 20%, ${grad[0]}, ${grad[1]})`,
        opacity: stopped ? 0.4 : 1,
        transition: "opacity .2s ease",
      }}
    >
      {photoUrl && (
        <img
          src={photoUrl}
          alt=""
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
      {steamy && !stopped && (
        <>
          <div style={{ position: "absolute", top: 8, left: "44%", width: 3, height: 16, borderRadius: 3, background: "rgba(255,255,255,0.65)", animation: "qrSteam 2.4s ease-in-out infinite" }} />
          <div style={{ position: "absolute", top: 8, left: "54%", width: 3, height: 16, borderRadius: 3, background: "rgba(255,255,255,0.5)", animation: "qrSteam 2.4s ease-in-out .5s infinite" }} />
        </>
      )}
      {!photoUrl && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%,-50%)",
            width: "60%",
            aspectRatio: "1",
            borderRadius: "50%",
            background: "rgba(251,246,236,0.94)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "inset 0 0 0 1px rgba(32,28,24,0.05)",
          }}
        >
          <i className={`ti ${icon}`} style={{ fontSize: 28, color: grad[1] }} />
        </div>
      )}
      <div style={{ position: "absolute", top: 10, right: 12, width: 6, height: 6, borderRadius: "50%", background: "rgba(251,246,236,0.55)" }} />
      <div style={{ position: "absolute", bottom: 14, left: 16, width: 4, height: 4, borderRadius: "50%", background: "rgba(251,246,236,0.4)" }} />
      {stopped && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(32,28,24,0.28)",
          }}
        >
          <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 10.5, fontWeight: 700, color: "#FBF6EC", background: "rgba(178,59,46,0.9)", padding: "4px 10px", borderRadius: 100 }}>
            Нет в наличии
          </span>
        </div>
      )}
    </div>
  );
}

function MiniPhoto({ icon, grad, photoUrl }) {
  return (
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: "50%",
        flexShrink: 0,
        overflow: "hidden",
        background: photoUrl ? COLORS.paper2 : `linear-gradient(145deg, ${grad[0]}, ${grad[1]})`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {photoUrl ? (
        <img src={photoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <i className={`ti ${icon}`} style={{ fontSize: 17, color: COLORS.paper2 }} />
      )}
    </div>
  );
}

function Stepper({ status }) {
  const idx = STEPS.indexOf(status);
  return (
    <div style={{ display: "flex", alignItems: "center", margin: "18px 0 4px" }}>
      {STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 64 }}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: "50%",
                background: i <= idx ? COLORS.pine : "transparent",
                border: `2px solid ${i <= idx ? COLORS.pine : COLORS.line}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background .3s, border-color .3s",
                animation: i === idx && s !== "Подан" ? "qrPulse 1.8s ease-in-out infinite" : "none",
              }}
            >
              {i < idx ? (
                <i className="ti ti-check" style={{ fontSize: 14, color: COLORS.paper2 }} />
              ) : i === idx ? (
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: COLORS.paper2 }} />
              ) : null}
            </div>
            <span
              style={{
                fontFamily: "Manrope, sans-serif",
                fontSize: 11,
                marginTop: 6,
                color: i <= idx ? COLORS.ink : "#A79E8C",
                fontWeight: i === idx ? 700 : 500,
                textAlign: "center",
              }}
            >
              {s}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div
              style={{
                flex: 1,
                height: 2,
                background: i < idx ? COLORS.pine : COLORS.line,
                marginBottom: 18,
                transition: "background .3s",
              }}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function Ticket({ order }) {
  return (
    <div style={{ position: "relative", margin: "0 0 18px" }}>
      <div
        style={{
          background: COLORS.paper2,
          border: `1.5px dashed ${COLORS.goldDeep}`,
          borderRadius: 16,
          padding: "20px 20px 16px",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontFamily: "Fraunces, serif", fontWeight: 600, fontSize: 17, color: COLORS.ink }}>
            Заказ №{order.id}
          </span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: COLORS.goldDeep }}>
            стол {order.table}
          </span>
        </div>
        <Stepper status={order.status} />
        <div style={{ borderTop: `1px dashed ${COLORS.line}`, marginTop: 10, paddingTop: 10 }}>
          {order.items.map((it) => (
            <div
              key={it.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: "Manrope, sans-serif",
                fontSize: 13,
                color: COLORS.ink,
                padding: "3px 0",
              }}
            >
              <span>
                {it.qty} × {it.name}
              </span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{fmt(it.qty * it.price)}</span>
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: `1px dashed ${COLORS.line}`,
            marginTop: 8,
            paddingTop: 8,
            fontFamily: "Manrope, sans-serif",
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          <span>Итого</span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{fmt(order.total)}</span>
        </div>
        {order.payment && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "Manrope, sans-serif", fontSize: 12, color: "#8A8071" }}>
              <i className={`ti ${PAYMENTS.find((p) => p.id === order.payment)?.icon}`} style={{ fontSize: 14 }} />
              {PAYMENTS.find((p) => p.id === order.payment)?.name}
            </span>
            <span
              style={{
                fontFamily: "Manrope, sans-serif",
                fontSize: 10.5,
                fontWeight: 700,
                color: order.payment === "online" ? COLORS.pine : COLORS.goldDeep,
                background: order.payment === "online" ? "rgba(30,74,61,0.12)" : "rgba(227,162,59,0.16)",
                padding: "3px 9px",
                borderRadius: 100,
              }}
            >
              {order.payment === "online" ? "Оплачено" : "При получении"}
            </span>
          </div>
        )}
      </div>
      <div
        style={{
          position: "absolute",
          left: -8,
          top: "50%",
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: COLORS.paper,
          transform: "translateY(-50%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -8,
          top: "50%",
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: COLORS.paper,
          transform: "translateY(-50%)",
        }}
      />
    </div>
  );
}

function GuestApp({ menu, stopList, orders, addOrder, bookings, addBooking, tableNo }) {
  const [tab, setTab] = useState("menu");
  const [activeCat, setActiveCat] = useState("start");
  const [cart, setCart] = useState({});
  const [cartOpen, setCartOpen] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [comment, setComment] = useState("");
  const [payment, setPayment] = useState("card_arrival");
  const [bookForm, setBookForm] = useState({ zone: "hall", date: "", time: "19:00", guests: 4, tariff: "family" });
  const [bookConfirmed, setBookConfirmed] = useState(false);

  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ ...menu.find((m) => m.id === Number(id)), qty }));
  const cartCount = cartItems.reduce((a, b) => a + b.qty, 0);
  const cartTotal = cartItems.reduce((a, b) => a + b.qty * b.price, 0);

  const activeOrder = orders.find((o) => o.id === activeOrderId);

  function changeQty(id, delta) {
    setCart((c) => {
      const next = { ...c, [id]: Math.max(0, (c[id] || 0) + delta) };
      return next;
    });
  }

  function placeOrder() {
    if (cartItems.length === 0) return;
    const id = addOrder({ table: tableNo, items: cartItems, comment, payment });
    setActiveOrderId(id);
    setCart({});
    setComment("");
    setCartOpen(false);
    setTab("order");
  }

  const deposit = useMemo(() => {
    const t = TARIFFS.find((t) => t.id === bookForm.tariff);
    return (t?.rate || 0) * Number(bookForm.guests || 0);
  }, [bookForm.tariff, bookForm.guests]);

  function submitBooking(e) {
    e.preventDefault();
    if (!bookForm.date) return;
    addBooking({ ...bookForm, deposit, guests: Number(bookForm.guests) });
    setBookConfirmed(true);
    setTimeout(() => setBookConfirmed(false), 3200);
  }

  const visibleMenu = menu.filter((m) => m.cat === activeCat);

  return (
    <div
      style={{
        maxWidth: 430,
        margin: "0 auto",
        background: COLORS.paper,
        borderRadius: 28,
        boxShadow: "0 1px 0 " + COLORS.line,
        border: `1px solid ${COLORS.line}`,
        overflow: "hidden",
        position: "relative",
        minHeight: 760,
      }}
    >
      {/* header */}
      <div style={{ padding: "22px 20px 14px", background: COLORS.ink }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontFamily: "Fraunces, serif", fontWeight: 700, fontSize: 22, color: COLORS.paper2, letterSpacing: 0.2 }}>
              QRest
            </div>
            <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 11, color: "#B9AF9A", marginTop: 1 }}>
              Family Park · цифровое меню
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "rgba(227,162,59,0.16)",
              border: `1px solid ${COLORS.gold}`,
              padding: "6px 12px",
              borderRadius: 100,
            }}
          >
            <i className="ti ti-qrcode" style={{ fontSize: 14, color: COLORS.gold }} />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: COLORS.gold, fontWeight: 600 }}>
              Стол №{tableNo}
            </span>
          </div>
        </div>
      </div>

      {/* content */}
      <div style={{ padding: "18px 20px 100px", minHeight: 600 }}>
        {tab === "menu" && (
          <>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, marginBottom: 16 }}>
              {CATS.map((c) => (
                <button
                  key={c.id}
                  className="qr-btn"
                  onClick={() => setActiveCat(c.id)}
                  style={{
                    whiteSpace: "nowrap",
                    padding: "9px 15px",
                    borderRadius: 100,
                    border: `1px solid ${activeCat === c.id ? COLORS.pine : COLORS.line}`,
                    background: activeCat === c.id ? COLORS.pine : "transparent",
                    color: activeCat === c.id ? COLORS.paper2 : COLORS.ink,
                    fontFamily: "Manrope, sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {visibleMenu.map((item, i) => {
                const stopped = stopList.has(item.id);
                const cat = CATS.find((c) => c.id === item.cat);
                const qty = cart[item.id] || 0;
                return (
                  <div
                    key={`${activeCat}-${item.id}`}
                    className="qr-card"
                    style={{
                      background: COLORS.paper2,
                      border: `1px solid ${COLORS.line}`,
                      borderRadius: 16,
                      overflow: "hidden",
                      animationDelay: `${i * 35}ms`,
                    }}
                  >
                    <DishPhoto icon={item.icon} grad={cat.grad} photoUrl={item.photoUrl} stopped={stopped} steamy={item.cat === "hot" || item.cat === "soup"} />
                    <div style={{ padding: "10px 11px 12px" }}>
                      <div
                        style={{
                          fontFamily: "Fraunces, serif",
                          fontWeight: 600,
                          fontSize: 13.5,
                          lineHeight: 1.25,
                          color: stopped ? "#A79E8C" : COLORS.ink,
                          minHeight: 34,
                        }}
                      >
                        {item.name}
                      </div>
                      <div
                        style={{
                          fontFamily: "Manrope, sans-serif",
                          fontSize: 11,
                          color: "#8A8071",
                          marginTop: 2,
                          lineHeight: 1.35,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                          minHeight: 30,
                        }}
                      >
                        {item.desc}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: 13, color: COLORS.goldDeep }}>
                          {fmt(item.price)}
                        </span>
                        {stopped ? (
                          <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 10.5, fontWeight: 700, color: "#A79E8C" }}>—</span>
                        ) : qty === 0 ? (
                          <button
                            className="qr-btn"
                            onClick={() => changeQty(item.id, 1)}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              border: "none",
                              background: COLORS.pine,
                              color: COLORS.paper2,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <i className="ti ti-plus" style={{ fontSize: 15 }} />
                          </button>
                        ) : (
                          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                            <button
                              className="qr-btn"
                              onClick={() => changeQty(item.id, -1)}
                              style={{ width: 24, height: 24, borderRadius: "50%", border: `1px solid ${COLORS.pine}`, background: "transparent", color: COLORS.pine, cursor: "pointer", fontSize: 13 }}
                            >
                              −
                            </button>
                            <span
                              key={qty}
                              className="qr-bump"
                              style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: 13, minWidth: 12, textAlign: "center" }}
                            >
                              {qty}
                            </span>
                            <button
                              className="qr-btn"
                              onClick={() => changeQty(item.id, 1)}
                              style={{ width: 24, height: 24, borderRadius: "50%", border: "none", background: COLORS.pine, color: COLORS.paper2, cursor: "pointer", fontSize: 13 }}
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === "order" && (
          <div>
            <div style={{ fontFamily: "Fraunces, serif", fontWeight: 600, fontSize: 18, marginBottom: 12 }}>Статус заказа</div>
            {activeOrder ? (
              <Ticket order={activeOrder} />
            ) : (
              <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#8A8071", textAlign: "center", padding: "40px 10px" }}>
                <i className="ti ti-receipt" style={{ fontSize: 28, display: "block", margin: "0 auto 10px" }} />
                Активных заказов пока нет. Соберите корзину в меню.
              </div>
            )}
          </div>
        )}

        {tab === "book" && (
          <form onSubmit={submitBooking}>
            <div style={{ fontFamily: "Fraunces, serif", fontWeight: 600, fontSize: 18, marginBottom: 14 }}>Бронирование стола</div>

            <label style={fieldLabel}>Зона</label>
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              {ZONES.map((z) => (
                <button
                  type="button"
                  key={z.id}
                  onClick={() => setBookForm((f) => ({ ...f, zone: z.id }))}
                  style={{
                    flex: 1,
                    padding: "10px 6px",
                    borderRadius: 12,
                    border: `1px solid ${bookForm.zone === z.id ? COLORS.pine : COLORS.line}`,
                    background: bookForm.zone === z.id ? COLORS.pine : COLORS.paper2,
                    color: bookForm.zone === z.id ? COLORS.paper2 : COLORS.ink,
                    fontFamily: "Manrope, sans-serif",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {z.name}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              <div style={{ flex: 1 }}>
                <label style={fieldLabel}>Дата</label>
                <input
                  type="date"
                  required
                  value={bookForm.date}
                  onChange={(e) => setBookForm((f) => ({ ...f, date: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={fieldLabel}>Время</label>
                <input
                  type="time"
                  value={bookForm.time}
                  onChange={(e) => setBookForm((f) => ({ ...f, time: e.target.value }))}
                  style={inputStyle}
                />
              </div>
            </div>

            <label style={fieldLabel}>Количество гостей</label>
            <input
              type="number"
              min={1}
              max={20}
              value={bookForm.guests}
              onChange={(e) => setBookForm((f) => ({ ...f, guests: e.target.value }))}
              style={{ ...inputStyle, marginBottom: 14 }}
            />

            <label style={fieldLabel}>Тариф</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              {TARIFFS.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setBookForm((f) => ({ ...f, tariff: t.id }))}
                  style={{
                    textAlign: "left",
                    padding: "12px 14px",
                    borderRadius: 14,
                    border: `1px solid ${bookForm.tariff === t.id ? COLORS.gold : COLORS.line}`,
                    background: bookForm.tariff === t.id ? "rgba(227,162,59,0.14)" : COLORS.paper2,
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 13, color: COLORS.ink }}>{t.name}</span>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: COLORS.goldDeep }}>{t.rate} с/чел</span>
                  </div>
                  <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 11.5, color: "#8A8071", marginTop: 2 }}>{t.desc}</div>
                </button>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: COLORS.ink,
                borderRadius: 14,
                padding: "13px 16px",
                marginBottom: 14,
              }}
            >
              <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, color: "#B9AF9A" }}>Депозит для брони</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 16, color: COLORS.gold }}>{fmt(deposit)}</span>
            </div>

            <button type="submit" style={primaryBtn}>
              {bookConfirmed ? "Бронь подтверждена ✓" : "Подтвердить бронь"}
            </button>

            {bookings.length > 0 && (
              <div style={{ marginTop: 22 }}>
                <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, fontWeight: 700, color: "#8A8071", marginBottom: 8 }}>ВАШИ БРОНИ</div>
                {bookings
                  .slice()
                  .reverse()
                  .slice(0, 3)
                  .map((b) => (
                    <div key={b.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderTop: `1px solid ${COLORS.line}`, fontFamily: "Manrope, sans-serif", fontSize: 12.5 }}>
                      <span>{ZONES.find((z) => z.id === b.zone)?.name} · {b.date} {b.time}</span>
                      <span style={{ color: COLORS.pine, fontWeight: 700 }}>{b.guests} гостей</span>
                    </div>
                  ))}
              </div>
            )}
          </form>
        )}
      </div>

      {/* floating cart bar */}
      {tab === "menu" && cartCount > 0 && (
        <div className="qr-cartbar" style={{ position: "absolute", left: 16, right: 16, bottom: 78 }}>
          <button
            className="qr-btn"
            onClick={() => setCartOpen(true)}
            style={{
              width: "100%",
              background: COLORS.pine,
              color: COLORS.paper2,
              border: "none",
              borderRadius: 16,
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              cursor: "pointer",
            }}
          >
            <span style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 14 }}>
              Корзина · {cartCount} {cartCount === 1 ? "блюдо" : "блюда"}
            </span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 15 }}>{fmt(cartTotal)}</span>
          </button>
        </div>
      )}

      {/* bottom nav */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          background: COLORS.paper2,
          borderTop: `1px solid ${COLORS.line}`,
          display: "flex",
          padding: "10px 10px 14px",
        }}
      >
        {[
          { id: "menu", label: "Меню", icon: "ti-tools-kitchen-2" },
          { id: "book", label: "Бронь", icon: "ti-calendar-event" },
          { id: "order", label: "Заказ", icon: "ti-receipt", badge: !!activeOrder && activeOrder.status !== "Подан" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3,
              cursor: "pointer",
              position: "relative",
            }}
          >
            <i className={`ti ${t.icon}`} style={{ fontSize: 20, color: tab === t.id ? COLORS.pine : "#A79E8C" }} />
            {t.badge && (
              <div style={{ position: "absolute", top: -2, right: "32%", width: 7, height: 7, borderRadius: "50%", background: COLORS.brick }} />
            )}
            <span
              style={{
                fontFamily: "Manrope, sans-serif",
                fontSize: 10.5,
                fontWeight: 700,
                color: tab === t.id ? COLORS.pine : "#A79E8C",
              }}
            >
              {t.label}
            </span>
          </button>
        ))}
      </div>

      {/* cart drawer */}
      {cartOpen && (
        <div
          className="qr-overlay"
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(32,28,24,0.55)",
            display: "flex",
            alignItems: "flex-end",
            zIndex: 5,
          }}
          onClick={() => setCartOpen(false)}
        >
          <div
            className="qr-drawer"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxHeight: "86%",
              overflowY: "auto",
              background: COLORS.paper,
              borderRadius: "22px 22px 0 0",
              padding: "18px 20px 24px",
            }}
          >
            <div style={{ width: 40, height: 4, borderRadius: 4, background: COLORS.line, margin: "0 auto 16px" }} />
            <div style={{ fontFamily: "Fraunces, serif", fontWeight: 600, fontSize: 18, marginBottom: 14 }}>Ваш заказ · стол {tableNo}</div>
            {cartItems.map((it) => {
              const cat = CATS.find((c) => c.id === it.cat);
              return (
                <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: `1px solid ${COLORS.line}` }}>
                  <MiniPhoto icon={it.icon} grad={cat.grad} photoUrl={it.photoUrl} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 13.5, fontWeight: 600 }}>{it.name}</div>
                    <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: COLORS.goldDeep }}>{fmt(it.price)}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <button className="qr-btn" onClick={() => changeQty(it.id, -1)} style={{ width: 26, height: 26, borderRadius: "50%", border: `1px solid ${COLORS.pine}`, background: "transparent", color: COLORS.pine, cursor: "pointer" }}>−</button>
                    <span key={it.qty} className="qr-bump" style={{ fontFamily: "'JetBrains Mono', monospace", minWidth: 14, textAlign: "center" }}>{it.qty}</span>
                    <button className="qr-btn" onClick={() => changeQty(it.id, 1)} style={{ width: 26, height: 26, borderRadius: "50%", border: "none", background: COLORS.pine, color: COLORS.paper2, cursor: "pointer" }}>+</button>
                  </div>
                </div>
              );
            })}
            <label style={{ ...fieldLabel, marginTop: 14 }}>Комментарий к заказу (необязательно)</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Например: без лука"
              rows={2}
              style={{ ...inputStyle, resize: "none", fontFamily: "Manrope, sans-serif" }}
            />

            <label style={{ ...fieldLabel, marginTop: 14 }}>Способ оплаты</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 4 }}>
              {PAYMENTS.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className="qr-btn"
                  onClick={() => setPayment(p.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "11px 14px",
                    borderRadius: 12,
                    border: `1px solid ${payment === p.id ? COLORS.gold : COLORS.line}`,
                    background: payment === p.id ? "rgba(227,162,59,0.14)" : COLORS.paper2,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <i className={`ti ${p.icon}`} style={{ fontSize: 17, color: payment === p.id ? COLORS.goldDeep : COLORS.ink }} />
                  <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, fontWeight: 600, color: COLORS.ink }}>{p.name}</span>
                  {payment === p.id && <i className="ti ti-check" style={{ marginLeft: "auto", fontSize: 16, color: COLORS.goldDeep }} />}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", margin: "16px 0", fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 15 }}>
              <span>Итого</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{fmt(cartTotal)}</span>
            </div>
            <button className="qr-btn" onClick={placeOrder} style={primaryBtn}>
              {payment === "online" ? "Оплатить и оформить" : "Оформить заказ"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const fieldLabel = {
  display: "block",
  fontFamily: "Manrope, sans-serif",
  fontSize: 11.5,
  fontWeight: 700,
  color: "#8A8071",
  marginBottom: 5,
  textTransform: "uppercase",
  letterSpacing: 0.3,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  borderRadius: 10,
  border: `1px solid ${COLORS.line}`,
  background: COLORS.paper2,
  fontFamily: "Manrope, sans-serif",
  fontSize: 13.5,
  color: COLORS.ink,
};

const primaryBtn = {
  width: "100%",
  background: COLORS.pine,
  color: COLORS.paper2,
  border: "none",
  borderRadius: 14,
  padding: "14px 0",
  fontFamily: "Manrope, sans-serif",
  fontWeight: 700,
  fontSize: 14.5,
  cursor: "pointer",
};

function StaffApp({ menu, orders, advanceStatus, stopList, toggleStop, uploadPhoto, bookings }) {
  const [tab, setTab] = useState("orders");
  const revenue = orders.reduce((a, o) => a + o.total, 0);
  const activeCount = orders.filter((o) => o.status !== "Подан").length;

  const columns = STEPS.map((s) => ({ status: s, items: orders.filter((o) => o.status === s) }));

  return (
    <div style={{ background: "#17211D", borderRadius: 20, padding: "22px 22px 28px", color: "#EDE7D8" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontFamily: "Fraunces, serif", fontWeight: 700, fontSize: 20 }}>QRest · Персонал</div>
          <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, color: "#8FA79B" }}>Family Park, зал управления</div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <MetricPill label="Активных заказов" value={activeCount} />
          <MetricPill label="Выручка за смену" value={fmt(revenue)} />
          <MetricPill label="Броней" value={bookings.length} />
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {[
          { id: "orders", label: "Заказы" },
          { id: "bookings", label: "Брони" },
          { id: "stop", label: "Стоп-лист" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: "8px 16px",
              borderRadius: 100,
              border: `1px solid ${tab === t.id ? COLORS.gold : "#2C3A33"}`,
              background: tab === t.id ? "rgba(227,162,59,0.14)" : "transparent",
              color: tab === t.id ? COLORS.gold : "#B9C4BB",
              fontFamily: "Manrope, sans-serif",
              fontWeight: 700,
              fontSize: 12.5,
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          {columns.map((col) => (
            <div key={col.status} style={{ background: "#1F2B25", borderRadius: 16, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 13 }}>{col.status}</span>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#8FA79B" }}>{col.items.length}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {col.items.length === 0 && (
                  <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, color: "#5E6F66", padding: "10px 0" }}>Пусто</div>
                )}
                {col.items.map((o) => (
                  <div key={o.id} className="qr-card" style={{ background: "#17211D", border: "1px solid #2C3A33", borderRadius: 12, padding: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: COLORS.gold, fontWeight: 600 }}>№{o.id}</span>
                      <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 11.5, color: "#8FA79B" }}>стол {o.table}</span>
                    </div>
                    <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, color: "#C7D0C9", lineHeight: 1.5 }}>
                      {o.items.map((it) => `${it.qty}× ${it.name}`).join(", ")}
                    </div>
                    {o.payment && (
                      <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 6 }}>
                        <i className={`ti ${PAYMENTS.find((p) => p.id === o.payment)?.icon}`} style={{ fontSize: 12.5, color: o.payment === "online" ? COLORS.gold : "#8FA79B" }} />
                        <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 10.5, color: o.payment === "online" ? COLORS.gold : "#8FA79B", fontWeight: 600 }}>
                          {o.payment === "online" ? "Оплачено онлайн" : "Оплата при получении"}
                        </span>
                      </div>
                    )}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 13 }}>{fmt(o.total)}</span>
                      {o.status !== "Подан" && (
                        <button
                          className="qr-btn"
                          onClick={() => advanceStatus(o.id)}
                          style={{
                            fontFamily: "Manrope, sans-serif",
                            fontSize: 11.5,
                            fontWeight: 700,
                            padding: "6px 12px",
                            borderRadius: 100,
                            border: "none",
                            background: COLORS.pine,
                            color: "#EDE7D8",
                            cursor: "pointer",
                          }}
                        >
                          {o.status === "Принят" ? "Начать готовить →" : "Отметить подан →"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "bookings" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {bookings.map((b) => (
            <div key={b.id} style={{ background: "#1F2B25", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <div style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 13.5 }}>
                  {ZONES.find((z) => z.id === b.zone)?.name} · {b.date} {b.time}
                </div>
                <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, color: "#8FA79B", marginTop: 2 }}>
                  {b.guests} гостей · тариф {TARIFFS.find((t) => t.id === b.tariff)?.name}
                </div>
              </div>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: COLORS.gold }}>{fmt(b.deposit)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "stop" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
          {menu.map((item) => {
            const stopped = stopList.has(item.id);
            const cat = CATS.find((c) => c.id === item.cat);
            return (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  background: "#1F2B25",
                  border: `1px solid ${stopped ? COLORS.brick : "#2C3A33"}`,
                  borderRadius: 12,
                  padding: "10px 14px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <label
                    title="Загрузить фото блюда"
                    style={{ cursor: "pointer", flexShrink: 0 }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadPhoto(item.id, file);
                        e.target.value = "";
                      }}
                    />
                    <MiniPhoto icon={item.icon} grad={cat.grad} photoUrl={item.photoUrl} />
                  </label>
                  <span
                    style={{
                      fontFamily: "Manrope, sans-serif",
                      fontSize: 12.5,
                      color: stopped ? "#E39A90" : "#EDE7D8",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.name}
                  </span>
                </div>
                <button
                  onClick={() => toggleStop(item.id)}
                  style={{
                    flexShrink: 0,
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    fontFamily: "Manrope, sans-serif",
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: stopped ? "#E39A90" : "#8FA79B",
                  }}
                >
                  {stopped ? "В стопе" : "В наличии"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MetricPill({ label, value }) {
  return (
    <div style={{ background: "#1F2B25", borderRadius: 12, padding: "8px 14px" }}>
      <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 10.5, color: "#8FA79B" }}>{label}</div>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 15, color: "#EDE7D8" }}>{value}</div>
    </div>
  );
}

// Приводим строку из orders + вложенные order_items к тому формату,
// который уже ожидают GuestApp / StaffApp / Ticket (table, items[], total).
function mapOrderRow(row) {
  return {
    id: row.id,
    table: row.table_no,
    status: row.status,
    comment: row.comment || "",
    payment: row.payment,
    total: row.total,
    items: (row.order_items || []).map((it) => ({
      id: it.menu_item_id,
      name: it.name,
      price: it.price,
      qty: it.qty,
    })),
  };
}

function mapMenuRow(row) {
  return { id: row.id, cat: row.cat, name: row.name, desc: row.description, price: row.price, icon: row.icon, photoUrl: row.photo_url || null };
}

// Пароль для входа в панель персонала. Это простая защита от случайных гостей,
// не полноценная авторизация — при желании поменяй строку ниже на свой пароль.
const STAFF_PASSWORD = "Baron006";

export default function QRestApp() {
  const [view, setView] = useState("guest");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [staffUnlocked, setStaffUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem("qrest_staff_unlocked") === "1";
    } catch {
      return false;
    }
  });
  const [staffPwdInput, setStaffPwdInput] = useState("");
  const [staffPwdError, setStaffPwdError] = useState(false);

  function handleStaffUnlock(e) {
    e.preventDefault();
    if (staffPwdInput === STAFF_PASSWORD) {
      setStaffUnlocked(true);
      setStaffPwdError(false);
      try {
        sessionStorage.setItem("qrest_staff_unlocked", "1");
      } catch {}
    } else {
      setStaffPwdError(true);
    }
    setStaffPwdInput("");
  }

  const [menuRows, setMenuRows] = useState([]); // сырые строки menu_items, включая is_available
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);

  const menu = useMemo(() => menuRows.map(mapMenuRow), [menuRows]);
  const stopList = useMemo(() => new Set(menuRows.filter((m) => !m.is_available).map((m) => m.id)), [menuRows]);

  // Первичная загрузка всего, что нужно для экрана
  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      setLoading(true);
      const [menuRes, ordersRes, bookingsRes] = await Promise.all([
        supabase.from("menu_items").select("*").order("sort_order", { ascending: true }),
        supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: true }),
        supabase.from("bookings").select("*").order("created_at", { ascending: true }),
      ]);

      if (cancelled) return;

      const firstError = menuRes.error || ordersRes.error || bookingsRes.error;
      if (firstError) {
        setLoadError(firstError.message);
      } else {
        setMenuRows(menuRes.data);
        setOrders(ordersRes.data.map(mapOrderRow));
        setBookings(bookingsRes.data);
      }
      setLoading(false);
    }

    loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  // Realtime: заказы и бронирования, сделанные с других устройств (гость/касса),
  // сразу прилетают на панель персонала без перезагрузки страницы.
  useEffect(() => {
    const channel = supabase
      .channel("qrest-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, async (payload) => {
        if (payload.eventType === "DELETE") {
          setOrders((os) => os.filter((o) => o.id !== payload.old.id));
          return;
        }
        const { data } = await supabase.from("orders").select("*, order_items(*)").eq("id", payload.new.id).single();
        if (!data) return;
        const mapped = mapOrderRow(data);
        setOrders((os) => {
          const exists = os.some((o) => o.id === mapped.id);
          return exists ? os.map((o) => (o.id === mapped.id ? mapped : o)) : [...os, mapped];
        });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, (payload) => {
        if (payload.eventType === "DELETE") {
          setMenuRows((rows) => rows.filter((r) => r.id !== payload.old.id));
          return;
        }
        setMenuRows((rows) => {
          const exists = rows.some((r) => r.id === payload.new.id);
          return exists ? rows.map((r) => (r.id === payload.new.id ? payload.new : r)) : [...rows, payload.new];
        });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "bookings" }, (payload) => {
        setBookings((bs) => (bs.some((b) => b.id === payload.new.id) ? bs : [...bs, payload.new]));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const toggleStop = useCallback(
    async (id) => {
      const row = menuRows.find((m) => m.id === id);
      if (!row) return;
      const nextAvailable = !row.is_available;
      // Обновляем экран сразу, не дожидаясь ответа сервера
      setMenuRows((rows) => rows.map((r) => (r.id === id ? { ...r, is_available: nextAvailable } : r)));
      const { error } = await supabase.from("menu_items").update({ is_available: nextAvailable }).eq("id", id);
      if (error) {
        // откатываем при ошибке
        setMenuRows((rows) => rows.map((r) => (r.id === id ? { ...r, is_available: row.is_available } : r)));
        console.error("Не удалось обновить стоп-лист:", error.message);
      }
    },
    [menuRows]
  );

  const uploadPhoto = useCallback(async (id, file) => {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${id}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("dish-photos").upload(path, file, { upsert: true, cacheControl: "3600" });
    if (upErr) {
      console.error("Не удалось загрузить фото:", upErr.message);
      return;
    }
    const { data: pub } = supabase.storage.from("dish-photos").getPublicUrl(path);
    const photoUrl = pub?.publicUrl;
    if (!photoUrl) return;

    setMenuRows((rows) => rows.map((r) => (r.id === id ? { ...r, photo_url: photoUrl } : r)));
    const { error } = await supabase.from("menu_items").update({ photo_url: photoUrl }).eq("id", id);
    if (error) console.error("Не удалось сохранить фото блюда:", error.message);
  }, []);

  const addOrder = useCallback(async ({ table, items, comment, payment }) => {
    const total = items.reduce((a, b) => a + b.qty * b.price, 0);
    const { data: orderRow, error: orderErr } = await supabase
      .from("orders")
      .insert({ table_no: table, status: "Принят", comment, payment, total })
      .select()
      .single();
    if (orderErr || !orderRow) {
      console.error("Не удалось создать заказ:", orderErr?.message);
      return null;
    }

    const itemRows = items.map((it) => ({ order_id: orderRow.id, menu_item_id: it.id, name: it.name, price: it.price, qty: it.qty }));
    const { error: itemsErr } = await supabase.from("order_items").insert(itemRows);
    if (itemsErr) console.error("Не удалось сохранить состав заказа:", itemsErr.message);

    const newOrder = mapOrderRow({ ...orderRow, order_items: itemRows });
    setOrders((os) => [...os, newOrder]);
    return orderRow.id;
  }, []);

  const advanceStatus = useCallback(
    async (id) => {
      const current = orders.find((o) => o.id === id);
      if (!current) return;
      const idx = STEPS.indexOf(current.status);
      const nextStatus = STEPS[Math.min(idx + 1, STEPS.length - 1)];
      setOrders((os) => os.map((o) => (o.id === id ? { ...o, status: nextStatus } : o)));
      const { error } = await supabase.from("orders").update({ status: nextStatus }).eq("id", id);
      if (error) console.error("Не удалось обновить статус заказа:", error.message);
    },
    [orders]
  );

  const addBooking = useCallback(async (b) => {
    const { data, error } = await supabase
      .from("bookings")
      .insert({ zone: b.zone, date: b.date, time: b.time, guests: b.guests, tariff: b.tariff, deposit: b.deposit })
      .select()
      .single();
    if (error) {
      console.error("Не удалось сохранить бронь:", error.message);
      return;
    }
    setBookings((bs) => [...bs, data]);
  }, []);

  return (
    <div style={{ fontFamily: "Manrope, sans-serif", padding: "0 0 8px" }}>
      <style>{FONTS}</style>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/tabler-icons/2.44.0/iconfont/tabler-icons.min.css" />

      <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", background: "#EFE6D0", borderRadius: 100, padding: 4, border: `1px solid ${COLORS.line}` }}>
          {[
            { id: "guest", label: "Экран гостя" },
            { id: "staff", label: "Панель персонала" },
          ].map((v) => (
            <button
              key={v.id}
              onClick={() => setView(v.id)}
              style={{
                padding: "8px 18px",
                borderRadius: 100,
                border: "none",
                background: view === v.id ? COLORS.ink : "transparent",
                color: view === v.id ? COLORS.paper2 : COLORS.ink,
                fontFamily: "Manrope, sans-serif",
                fontWeight: 700,
                fontSize: 12.5,
                cursor: "pointer",
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 40, fontFamily: "Manrope, sans-serif", color: COLORS.ink }}>Загрузка…</div>
      ) : loadError ? (
        <div style={{ textAlign: "center", padding: 40, fontFamily: "Manrope, sans-serif", color: COLORS.brick }}>
          Не удалось загрузить данные: {loadError}
        </div>
      ) : view === "guest" ? (
        <GuestApp
          menu={menu}
          stopList={stopList}
          orders={orders}
          addOrder={addOrder}
          bookings={bookings}
          addBooking={addBooking}
          tableNo={12}
        />
      ) : !staffUnlocked ? (
        <form
          onSubmit={handleStaffUnlock}
          style={{
            maxWidth: 280,
            margin: "60px auto",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            textAlign: "center",
          }}
        >
          <div style={{ fontFamily: "Fraunces, serif", fontSize: 18, color: COLORS.ink }}>Вход для персонала</div>
          <input
            type="password"
            autoFocus
            value={staffPwdInput}
            onChange={(e) => {
              setStaffPwdInput(e.target.value);
              setStaffPwdError(false);
            }}
            placeholder="Пароль"
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: `1px solid ${staffPwdError ? COLORS.brick : COLORS.line}`,
              fontFamily: "Manrope, sans-serif",
              fontSize: 14,
              textAlign: "center",
              outline: "none",
            }}
          />
          {staffPwdError && (
            <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, color: COLORS.brick }}>Неверный пароль</div>
          )}
          <button
            type="submit"
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: "none",
              background: COLORS.ink,
              color: COLORS.paper2,
              fontFamily: "Manrope, sans-serif",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Войти
          </button>
        </form>
      ) : (
        <StaffApp menu={menu} orders={orders} advanceStatus={advanceStatus} stopList={stopList} toggleStop={toggleStop} uploadPhoto={uploadPhoto} bookings={bookings} />
      )}
    </div>
  );
}
