export async function POST(req: Request) {
  const { answers } = await req.json();

  const evaluateAnswer = (ans: string) => {
    const text = ans.toLowerCase();

    let clarity = 4;
    let fluency = 4;
    let patience = 4;
    let warmth = 4;

    // Clarity
    if (text.length > 40) clarity += 2;
    if (text.includes("example") || text.includes("like")) clarity += 2;

    // Fluency
    if (text.split(" ").length > 10) fluency += 2;

    // Patience
    if (text.includes("step") || text.includes("first")) patience += 2;

    // Warmth
    if (
      text.includes("don't worry") ||
      text.includes("its okay") ||
      text.includes("it's okay")
    )
      warmth += 2;

    return { clarity, fluency, patience, warmth };
  };

  let total = { clarity: 0, fluency: 0, patience: 0, warmth: 0 };

  answers.forEach((ans: string) => {
    const score = evaluateAnswer(ans);
    total.clarity += score.clarity;
    total.fluency += score.fluency;
    total.patience += score.patience;
    total.warmth += score.warmth;
  });

  const result = {
    clarity: Math.min(10, Math.round(total.clarity / answers.length)),
    fluency: Math.min(10, Math.round(total.fluency / answers.length)),
    patience: Math.min(10, Math.round(total.patience / answers.length)),
    warmth: Math.min(10, Math.round(total.warmth / answers.length)),
    feedback:
      "Goood effort. Try adding clearer explanations, real-life examples, and a structured step-by-step approach.",
  };

  return Response.json(result);
}