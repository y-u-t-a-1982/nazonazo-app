/**
 * なぞなぞアプリ 本体
 * ------------------------------------------------------------
 * ビルド不要のプロトタイプ構成（React/ReactDOM/Babel は index.html で CDN 読み込み）。
 * 状態は localStorage に保存し、今後スコアなどを足しやすいように
 * 「進行状況(progress)」と「統計(stats)」を分けた構造にしています。
 */
const { useState, useEffect } = React;

const STORAGE_KEY = "nazonazo_progress_v1";
const PAPA_PHOTO_SRC = "assets/papa.jpg?v=3";

/** パパの写真。assets/papa.jpg が無い・読み込めない場合は絵文字アイコンで代用する */
function PapaAvatar({ className }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`${className} bg-orange-200 flex items-center justify-center text-4xl`}>
        👨
      </div>
    );
  }

  return (
    <img
      src={PAPA_PHOTO_SRC}
      alt="パパ"
      className={`${className} object-cover`}
      onError={() => setFailed(true)}
    />
  );
}

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** progress の形。将来スコア機能を足しやすいように stats を分離してある */
function createNewCycle(allIds, prevStats) {
  const order = shuffle(allIds);
  const currentId = order.shift();
  return {
    version: 1,
    currentId,
    remainingIds: order,
    revealed: false,
    justCompletedCycle: Boolean(prevStats),
    stats: prevStats || {
      cyclesCompleted: 0,
      totalAnswered: 0,
      // riddleId -> 表示回数。今後「せいかい率」などを足す土台として保持。
      perRiddle: {},
    },
  };
}

function loadProgress(allIds) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.currentId !== "undefined" &&
      allIds.includes(parsed.currentId) &&
      Array.isArray(parsed.remainingIds)
    ) {
      return parsed;
    }
  } catch (e) {
    // 壊れたデータは無視して新規スタート
  }
  return null;
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    // localStorage が使えない環境でもアプリ自体は動くようにする
  }
}

function App() {
  const allRiddles = window.RIDDLES;
  const allIds = allRiddles.map((r) => r.id);

  const [progress, setProgress] = useState(() => {
    return loadProgress(allIds) || createNewCycle(allIds, null);
  });

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const currentRiddle = allRiddles.find((r) => r.id === progress.currentId);
  const totalCount = allRiddles.length;

  const handleReveal = () => {
    setProgress((prev) => {
      const key = String(prev.currentId);
      const perRiddle = { ...prev.stats.perRiddle };
      perRiddle[key] = (perRiddle[key] || 0) + 1;
      return {
        ...prev,
        revealed: true,
        justCompletedCycle: false,
        stats: {
          ...prev.stats,
          totalAnswered: prev.stats.totalAnswered + 1,
          perRiddle,
        },
      };
    });
  };

  const handleNext = () => {
    setProgress((prev) => {
      if (prev.remainingIds.length === 0) {
        return createNewCycle(allIds, {
          ...prev.stats,
          cyclesCompleted: prev.stats.cyclesCompleted + 1,
        });
      }
      const remaining = [...prev.remainingIds];
      const nextId = remaining.shift();
      return {
        ...prev,
        currentId: nextId,
        remainingIds: remaining,
        revealed: false,
        justCompletedCycle: false,
      };
    });
  };

  if (!currentRiddle) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-br from-sky-200 via-yellow-100 to-pink-200">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-2">
          <PapaAvatar className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-white shadow-lg mb-3" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-center text-pink-600 leading-snug drop-shadow-sm">
            パパからの
            <br />
            なぞなぞ挑戦状
          </h1>
        </div>

        <p className="text-center text-base font-bold text-gray-500 mb-4">
          のこり {progress.remainingIds.length} もん / ぜんぶで {totalCount} もん
        </p>

        {progress.justCompletedCycle && (
          <div className="mb-4 rounded-2xl bg-green-100 border-2 border-green-400 text-green-700 text-center font-bold py-3 px-4">
            🎉 ぜんもんクリア！また さいしょから いくよ！
          </div>
        )}

        <div className="relative bg-white rounded-3xl shadow-xl p-6 sm:p-8 mb-6 border-4 border-yellow-300 mt-10">
          <PapaAvatar className="absolute -top-9 left-6 w-16 h-16 rounded-full border-4 border-yellow-300 shadow-md bg-white" />

          <p className="ml-16 -mt-1 mb-2 text-sm font-bold text-orange-500">パパ「さあ、といてみて!」</p>

          <p className="text-2xl sm:text-3xl font-bold text-gray-800 leading-relaxed whitespace-pre-wrap">
            {currentRiddle.question}
          </p>

          {progress.revealed && (
            <div className="mt-6 bg-yellow-100 border-2 border-yellow-400 rounded-2xl p-4 text-center">
              <p className="text-sm font-bold text-yellow-700 mb-1">こたえ</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-orange-600">{currentRiddle.answer}</p>
              {currentRiddle.explanation && (
                <p className="mt-3 pt-3 border-t border-yellow-300 text-base text-yellow-800 leading-relaxed">
                  💡 {currentRiddle.explanation}
                </p>
              )}
            </div>
          )}
        </div>

        {!progress.revealed ? (
          <button
            onClick={handleReveal}
            className="w-full py-5 rounded-full bg-orange-400 active:bg-orange-500 active:scale-95 transition text-white text-2xl font-bold shadow-lg"
          >
            こたえを見る
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="w-full py-5 rounded-full bg-sky-400 active:bg-sky-500 active:scale-95 transition text-white text-2xl font-bold shadow-lg"
          >
            つぎの問題へ
          </button>
        )}

        <p className="text-center text-xs text-gray-400 mt-6">
          これまでに答えた数：{progress.stats.totalAnswered}問 ・ クリア周回：{progress.stats.cyclesCompleted}回
        </p>
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
