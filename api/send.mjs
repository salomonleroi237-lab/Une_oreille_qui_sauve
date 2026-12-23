const erreur = (message, status) => Response.json({ error: message }, { status });

export async function POST(request) {
  const body = (await request.json().catch(() => null)) ?? {};
  const pseudo = String(body.pseudo ?? "").trim().slice(0, 40);
  const theme = String(body.theme ?? "").trim().slice(0, 60);
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();

  // Champ piège  est: invisible pour les visiteurs, rempli par les robots
  if (body.ne_pas_remplir) return erreur("Envoi refusé", 400);

  if (message.length < 10 || message.length > 10000) {
    return erreur("Le message doit faire entre 10 et 10 000 caractères", 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return erreur("Adresse email invalide", 400);
  }
  if (!body.consentement) return erreur("Le consentement est requis", 400);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: process.env.EMAIL_TO,
        ...(email && { reply_to: email }),
        subject: "Nouveau message — Une Oreille Qui Sauve",
        text: [
          `Pseudo : ${pseudo || "Anonyme"}`,
          `Sujet : ${theme || "Non précisé"}`,
          `Email : ${email || "Non laissé (réponse impossible)"}`,
          "",
          message,
        ].join("\n"),
      }),
    });

    if (!res.ok) {
      console.error("Erreur Resend :", res.status, await res.text());
      return erreur("Échec de l'envoi", 502);
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Erreur d'envoi :", err.message);
    return erreur("Échec de l'envoi", 500);
  }
}
