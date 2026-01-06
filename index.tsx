import React, { useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from '@google/genai';

// --- Types ---
interface Problem {
  id: number;
  num1: number;
  num2: number;
  operator: '+' | '-';
  answer: number;
  userAnswer: string;
  isCorrect?: boolean;
  animal: string;
}

const ANIMALS = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🦄', '🐝', '🦒', '🐘', '🦔'];

const MathExam: React.FC = () => {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<string>('');
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [score, setScore] = useState(0);

  const generateProblems = () => {
    const newProblems: Problem[] = [];
    for (let i = 0; i < 10; i++) {
      const isAddition = Math.random() > 0.5;
      let num1, num2, answer, operator: '+' | '-';

      if (isAddition) {
        answer = Math.floor(Math.random() * 11); // 0-10
        num1 = Math.floor(Math.random() * (answer + 1));
        num2 = answer - num1;
        operator = '+';
      } else {
        num1 = Math.floor(Math.random() * 11); // 0-10
        num2 = Math.floor(Math.random() * (num1 + 1));
        answer = num1 - num2;
        operator = '-';
      }

      newProblems.push({
        id: i,
        num1,
        num2,
        operator,
        answer,
        userAnswer: '',
        animal: ANIMALS[Math.floor(Math.random() * ANIMALS.length)]
      });
    }
    setProblems(newProblems);
    setSubmitted(false);
    setFeedback('');
    setScore(0);
  };

  useEffect(() => {
    generateProblems();
  }, []);

  const handleInputChange = (id: number, val: string) => {
    if (submitted) return;
    setProblems(prev => prev.map(p => p.id === id ? { ...p, userAnswer: val.replace(/\D/g, '') } : p));
  };

  const getGeminiFeedback = async (finalScore: number) => {
    setLoadingFeedback(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `你是一个温柔的小学老师。学生在10以内的加减法测试中得到了 ${finalScore} 分（总分10分）。
      请写一段简短的（50字以内）、非常鼓励人的话，并用一个森林里的小动物作为比喻。
      回复语言：中文。`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });

      setFeedback(response.text || "太棒了！继续加油哦！");
    } catch (error) {
      console.error("Gemini Error:", error);
      setFeedback(finalScore === 10 ? "你是最棒的小天才！" : "没关系，多练习一定会进步的！");
    } finally {
      setLoadingFeedback(false);
    }
  };

  const handleSubmit = () => {
    let currentScore = 0;
    const gradedProblems = problems.map(p => {
      const isCorrect = parseInt(p.userAnswer) === p.answer;
      if (isCorrect) currentScore++;
      return { ...p, isCorrect };
    });
    setProblems(gradedProblems);
    setScore(currentScore);
    setSubmitted(true);
    getGeminiFeedback(currentScore);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center">
      <header className="text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-bold text-green-700 kids-font mb-2">
          🐾 森林数学闯关 🐾
        </h1>
        <p className="text-green-600 text-lg">挑战10以内的加减法，成为森林数学大王！</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 w-full max-w-6xl">
        {problems.map((p) => (
          <div 
            key={p.id} 
            className={`problem-card bg-white p-6 rounded-3xl shadow-lg border-4 transition-all duration-300 ${
              submitted 
                ? (p.isCorrect ? 'border-green-400 bg-green-50' : 'border-red-300 bg-red-50') 
                : 'border-yellow-200 hover:border-yellow-400'
            }`}
          >
            <div className="text-3xl mb-2 flex justify-between items-center">
              <span>{p.animal}</span>
              <span className="text-xs text-gray-400 font-mono">#{p.id + 1}</span>
            </div>
            <div className="text-2xl font-bold text-gray-700 flex items-center justify-center space-x-2">
              <span>{p.num1}</span>
              <span>{p.operator}</span>
              <span>{p.num2}</span>
              <span>=</span>
              <input
                type="text"
                maxLength={2}
                value={p.userAnswer}
                disabled={submitted}
                onChange={(e) => handleInputChange(p.id, e.target.value)}
                className={`w-12 h-12 text-center border-b-4 focus:outline-none rounded-lg text-2xl ${
                  submitted 
                    ? 'bg-transparent border-transparent' 
                    : 'border-yellow-300 focus:border-yellow-500 bg-yellow-50'
                }`}
              />
            </div>
            {submitted && !p.isCorrect && (
              <div className="mt-2 text-center text-red-500 font-bold text-sm">
                正确答案: {p.answer}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center space-y-6 w-full max-w-2xl">
        {!submitted ? (
          <button
            onClick={handleSubmit}
            className="bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-12 rounded-full text-2xl shadow-xl transform active:scale-95 transition-all"
          >
            提交试卷 ✍️
          </button>
        ) : (
          <div className="text-center bounce-in w-full bg-white p-8 rounded-3xl shadow-2xl border-4 border-green-500">
            <h2 className="text-3xl font-bold text-green-700 mb-2">你的得分: {score * 10} 分</h2>
            <div className="flex justify-center mb-4">
              {[...Array(10)].map((_, i) => (
                <span key={i} className={`text-2xl ${i < score ? 'grayscale-0' : 'grayscale opacity-30'}`}>
                  ⭐
                </span>
              ))}
            </div>
            <p className="text-xl text-gray-700 italic px-4 min-h-[3rem]">
              {loadingFeedback ? (
                <span className="animate-pulse">老师正在阅卷... 🦉</span>
              ) : (
                `“ ${feedback} ”`
              )}
            </p>
            <button
              onClick={generateProblems}
              className="mt-6 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-bold py-3 px-8 rounded-full text-lg shadow-lg transform active:scale-95 transition-all"
            >
              再考一次 🔄
            </button>
          </div>
        )}
      </div>

      <footer className="mt-16 text-gray-400 text-sm">
        加油！每天进步一点点！🦁🦒🐘
      </footer>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<MathExam />);
