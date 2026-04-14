"use client";

import { useState, useEffect } from "react";

export default function InterviewPage() {
  const questions = [
    "Explain fractions to a child.",
    "How would you handle a confused student?",
    "How do you keep students engaged?",
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [allAnswers, setAllAnswers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const [name, setName] = useState("");
  const [started, setStarted] = useState(false);

  const [aiMessage, setAiMessage] = useState(
    "Hi, I’ll be your AI interviewer today. Let’s begin."
  );

  const [typedFeedback, setTypedFeedback] = useState("");
  const [listening, setListening] = useState(false);

  const [dynamicQuestions, setDynamicQuestions] = useState<string[]>([]);
  const [explanation, setExplanation] = useState<any>(null);

  // 🔥 NEW FLOW HELPERS (ADDED ONLY)
  const getCurrentQuestion = (index: number) => {
    return dynamicQuestions[index] || questions[index];
  };

  const totalQuestions = Math.max(
    questions.length,
    dynamicQuestions.length
  );

  useEffect(() => {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }, []);

  const speak = (text: string): Promise<void> => {
    return new Promise((resolve) => {
      window.speechSynthesis.cancel();

      const speech = new SpeechSynthesisUtterance(text);

      speech.volume = 1;
      speech.rate = 1.20  ;
      speech.pitch = 1.50;

      const voices = window.speechSynthesis.getVoices();

      const femaleVoice =
        voices.find((v) => v.name.toLowerCase().includes("female")) ||
        voices.find((v) => v.name.toLowerCase().includes("zira")) ||
        voices.find((v) => v.name.toLowerCase().includes("samantha")) ||
        voices[0];

      if (femaleVoice) speech.voice = femaleVoice;

      speech.onend = () => resolve();

      window.speechSynthesis.speak(speech);
    });
  };

  useEffect(() => {
    if (!started) {
      speak(
        "Hi, welcome to your AI interview. I will evaluate your teaching skills. Let's begin."
      );
    }
  }, []);

  useEffect(() => {
    if (started && !loading && !result) {
      setTimeout(() => {
        speak(dynamicQuestions[currentIndex] || questions[currentIndex]);
      }, 400);
    }
  }, [currentIndex, started, dynamicQuestions]);

  // 🔥 NEW SAFE SPEAK (ADDED)
  useEffect(() => {
    if (started && !loading && !result) {
      setTimeout(() => {
        speak(getCurrentQuestion(currentIndex));
      }, 400);
    }
  }, [currentIndex, dynamicQuestions]);

  const isGoodAnswer = (ans: string) => {
    const text = ans.toLowerCase().trim();

    if (text.length < 25) return false;

    if (
      text.includes("don't know") ||
      text.includes("dont know") ||
      text.includes("not sure") ||
      text.includes("idk")
    ) {
      return false;
    }

    return true;
  };

  const getFollowUp = (ans: string) => {
    const text = ans.toLowerCase();

    if (text.length < 20) {
      return "Hmm, that answer feels a bit short. Can you explain it more clearly?";
    }

    if (text.includes("example") || text.includes("like")) {
      return "Nice! Using examples makes learning easier for students.";
    }

    if (text.includes("step") || text.includes("first")) {
      return "Good, breaking things into steps helps students understand better.";
    }

    return "Good effort. Let's move to the next question.";
  };

  const getDynamicQuestion = (ans: string, index: number) => {
    const text = ans.toLowerCase();

    if (index === 0) {
      return "I am a student and I still don’t understand. Can you explain again in a simpler way?";
    }

    if (text.includes("example") || text.includes("like")) {
      return "Can you explain the same concept without using an example?";
    }

    if (text.includes("step")) {
      return "What if the student is still confused after your explanation?";
    }

    return null;
  };

  const handleNext = async () => {
    if (!answer.trim()) {
      alert("Please enter your answer!");
      return;
    }

    const followUp = getFollowUp(answer);
    const good = isGoodAnswer(answer);

    setAiMessage(followUp);

    await speak(followUp);

    if (!good) return;

    const updatedAnswers = [...allAnswers, answer];
    setAllAnswers(updatedAnswers);

    const newQ = getDynamicQuestion(answer, currentIndex);

    if (newQ) {
      setDynamicQuestions((prev) => {
        const updated = [...prev];
        updated[currentIndex + 1] = newQ;
        return updated;
      });
    }

    // 🔥 NEW FLOW FIX (ADDED)
    const nextIndex = currentIndex + 1;

    if (nextIndex < totalQuestions && nextIndex >= questions.length) {
      setCurrentIndex(nextIndex);
      setAnswer("");
      return;
    }

    setAnswer("");

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);

      setTimeout(() => {
        speak(getCurrentQuestion(currentIndex + 1));
      }, 400);
    } else {
      setLoading(true);

      fetch("/api/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ answers: updatedAnswers }),
      })
        .then((res) => res.json())
        .then((data) => {
          const explain = {
            clarity:
              data.clarity > 7
                ? "Clear explanation with good examples"
                : "Try simplifying your explanation",
            fluency:
              data.fluency > 7
                ? "Smooth and structured"
                : "Improve sentence flow",
            patience:
              data.patience > 7
                ? "Good step-by-step teaching"
                : "Break concepts into steps",
            warmth:
              data.warmth > 7
                ? "Friendly and engaging"
                : "Add encouraging tone",
          };

          setExplanation(explain);

          setTimeout(() => {
            setResult(data);
            setLoading(false);
          }, 2500);
        })
        .catch((err) => {
          console.error(err);
          setLoading(false);
        });
    }
  };

  useEffect(() => {
    if (!result?.feedback) return;

    let index = 0;
    setTypedFeedback("");

    const interval = setInterval(() => {
      if (index < result.feedback.length) {
        setTypedFeedback((prev) => prev + result.feedback.charAt(index));
        index++;
      } else {
        clearInterval(interval);
      }
    }, 25);

    return () => clearInterval(interval);
  }, [result]);

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";

    setListening(true);
    recognition.start();

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setAnswer(transcript);
      setListening(false);
    };

    recognition.onerror = () => {
      setListening(false);
    };
  };

  const totalScore =
    (result?.clarity ?? 0) +
    (result?.fluency ?? 0) +
    (result?.patience ?? 0) +
    (result?.warmth ?? 0);

  const avgScore = totalScore / 4;
  const isSelected =
  avgScore >= 5 &&
  ((result?.clarity ?? 0) >= 6 || (result?.fluency ?? 0) >= 6);

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-black via-gray-900 to-black text-white px-4">

      {!started && (
        <div className="flex flex-col items-center">
          <div className="text-6xl mb-4 animate-bounce">🤖</div>

          <h1 className="text-4xl font-bold mb-6">HireSense AI</h1>
           <p className="text-sm text-gray-400 mb-4">
             AI-powered evaluation • Real-time feedback
          </p>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name..."
            className="w-full max-w-md px-4 py-3 rounded-xl bg-black/60 text-white border border-gray-600 mb-6"
          />

          <button
            onClick={() => name && setStarted(true)}
            className="bg-yellow-400 text-black px-6 py-3 rounded-xl"
          >
            Start Interview
          </button>
        </div>
      )}

      {started && loading && (
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mb-6"></div>
          <p>🤖 AI is analyzing your answers...</p>
        </div>
      )}

      {started && result && !loading && (
        <div className="text-center">
          <h1 className="text-3xl mb-6 text-yellow-400">
            {name}'s Result
          </h1>

          <div className="bg-black/60 p-6 rounded-xl border border-gray-700">

            {["clarity", "fluency", "patience", "warmth"].map((key) => (
              <div key={key} className="mb-3">
                <p>{key}: {result[key]}/10</p>
                <div className="bg-gray-700 h-2 rounded">
                  <div
                    className="bg-green-400 h-2 rounded"
                    style={{ width: `${result[key] * 10}%` }}
                  />
                </div>
                <p className="text-sm text-gray-400">
                  → {explanation?.[key]}
                </p>
              </div>
            ))}

            <p className="mt-4 text-yellow-400 min-h-[24px]">
              {typedFeedback}
              <span className="animate-pulse">|</span>
            </p>

            <p className={`mt-4 text-xl font-bold ${isSelected ? "text-green-400" : "text-red-400"}`}>
               {isSelected ? "🔥 SELECTED" : "❌ NEEDS IMPROVEMENT"}
            </p>
          </div>

          <button
            onClick={() => window.location.reload()}
            className="mt-6 bg-yellow-400 text-black px-6 py-3 rounded-xl"
          >
            Restart
          </button>
        </div>
      )}

      {started && !loading && !result && (
        <>
          <p className="text-yellow-400 italic mb-4">{aiMessage}</p>

          <p className="mb-2">
            Question {currentIndex + 1}
          </p>

          <p className="mb-4">
            {dynamicQuestions[currentIndex] || questions[currentIndex]}
          </p>

          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full max-w-xl p-4 bg-black/60 border border-gray-600 rounded mb-4"
          />

          <button
            onClick={startListening}
            className="mb-4 px-4 py-2 bg-gray-800 rounded"
          >
            {listening ? "🎤 Listening..." : "🎤 Speak Answer"}
          </button>

          <button
            onClick={handleNext}
            className="bg-yellow-400 text-black px-6 py-3 rounded"
          >
            {currentIndex === questions.length - 1 ? "Finish" : "Next"}
          </button>
        </>
      )}
    </main>
  );
}

