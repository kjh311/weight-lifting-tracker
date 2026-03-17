import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { ChevronRight, ChevronLeft, Plus, CheckCircle, Info, TrendingUp, X } from 'lucide-react';

interface Set {
  _id: string;
  weight: number;
  reps: number;
}

interface Exercise {
  _id: string;
  name: string;
  muscleGroup: string;
  targetReps: number;
}

interface Workout {
  _id: string;
  name: string;
  exerciseIds: Exercise[];
}

const ActiveWorkoutPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [exerciseData, setExerciseData] = useState<{ exercise: Exercise; sets: Set[]; recommendation: number; lastWeight: number } | null>(null);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [showAlert, setShowAlert] = useState(false);
  const [summary, setSummary] = useState<{ name: string; oldWeight: number; newWeight: number }[]>([]);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    const fetchWorkout = async () => {
      try {
        const res = await axios.get(`http://localhost:5001/api/workouts`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const w = res.data.find((item: any) => item._id === id);
        setWorkout(w);
      } catch (err) {
        console.error(err);
      }
    };
    fetchWorkout();
  }, [id, token]);

  useEffect(() => {
    if (workout && workout.exerciseIds[currentIndex]) {
      const fetchExercise = async () => {
        try {
          const res = await axios.get(`http://localhost:5001/api/exercises/${workout.exerciseIds[currentIndex]._id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setExerciseData(res.data);
          setWeight(res.data.recommendation ? res.data.recommendation.toString() : '');
          
          // Show alert if recommendation is higher than last weight
          if (res.data.recommendation > res.data.lastWeight && res.data.lastWeight > 0) {
            setShowAlert(true);
            setSummary(prev => [...prev, { 
              name: res.data.exercise.name, 
              oldWeight: res.data.lastWeight, 
              newWeight: res.data.recommendation 
            }]);
          }
        } catch (err) {
          console.error(err);
        }
      };
      fetchExercise();
    }
  }, [workout, currentIndex, token]);

  const handleAddSet = async () => {
    if (!weight || !reps || !exerciseData) return;
    try {
      const res = await axios.post('http://localhost:5001/api/sets', {
        exerciseId: exerciseData.exercise._id,
        weight: Number(weight),
        reps: Number(reps)
      }, { headers: { Authorization: `Bearer ${token}` } });
      setExerciseData({ ...exerciseData, sets: [...exerciseData.sets, res.data] });
      setReps('');
    } catch (err) {
      console.error(err);
    }
  };

  const nextExercise = () => {
    setShowAlert(false);
    if (currentIndex < (workout?.exerciseIds.length || 0) - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setIsFinished(true);
    }
  };

  if (isFinished) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-full max-w-sm bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-2xl border border-gray-100 dark:border-gray-700 animate-in zoom-in-95">
          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={48} />
          </div>
          <h1 className="text-3xl font-black mb-2">Workout Complete!</h1>
          <p className="text-gray-500 mb-8">You crushed your session today.</p>

          {summary.length > 0 && (
            <div className="mb-8 text-left space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <TrendingUp size={14} />
                Progress Suggestions
              </h3>
              {summary.map((item, i) => (
                <div key={i} className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800">
                  <p className="font-bold text-sm">{item.name}</p>
                  <p className="text-xs text-blue-600">Level up! {item.oldWeight} lbs → <strong>{item.newWeight} lbs</strong></p>
                </div>
              ))}
            </div>
          )}

          <button 
            onClick={() => navigate('/')}
            className="w-full p-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl shadow-blue-500/20 active:scale-95 transition-all"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (!workout || !exerciseData) return <div className="p-10 text-center font-bold">Loading Workout...</div>;

  const currentExercise = workout.exerciseIds[currentIndex];

  return (
    <div className="flex flex-col h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      {/* Progression Alert Toast */}
      {showAlert && (
        <div className="fixed top-20 left-4 right-4 z-50 animate-in slide-in-from-top-4 duration-500">
          <div className="bg-blue-600 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TrendingUp size={24} className="animate-bounce" />
              <div>
                <p className="text-sm font-black">Weight Suggestion!</p>
                <p className="text-xs opacity-90">Progressing to <strong>{exerciseData.recommendation} lbs</strong> today.</p>
              </div>
            </div>
            <button onClick={() => setShowAlert(false)} className="p-1 hover:bg-white/20 rounded-lg">
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      <header className="p-4 bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">{workout.name}</span>
          <span className="text-xs font-bold text-gray-400">Exercise {currentIndex + 1} of {workout.exerciseIds.length}</span>
        </div>
        <h1 className="text-2xl font-black">{currentExercise.name}</h1>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-6 pb-20 relative">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-lg border border-gray-100 dark:border-gray-700">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Weight (lbs)</label>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full p-4 text-3xl font-black bg-gray-50 dark:bg-gray-700 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/20 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Reps</label>
              <input
                type="number"
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                placeholder="0"
                className="w-full p-4 text-3xl font-black bg-gray-50 dark:bg-gray-700 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/20 transition-all"
              />
            </div>
          </div>
          <button
            onClick={handleAddSet}
            className="w-full p-4 bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2 hover:bg-blue-700 active:scale-95 transition-all"
          >
            <Plus size={24} />
            Log Set
          </button>
        </div>

        <div className="space-y-3">
          <h3 className="font-bold px-2 flex items-center justify-between">
            Sets Performed
            <span className="text-xs text-gray-400 uppercase">Target: {currentExercise.targetReps} reps</span>
          </h3>
          {exerciseData.sets.slice().reverse().map((set, i) => (
            <div key={set._id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
              <span className="font-bold text-gray-400">Set {exerciseData.sets.length - i}</span>
              <div className="flex items-center gap-4">
                <span className="text-lg font-black">{set.weight}<small className="text-gray-400 font-normal ml-1">lbs</small></span>
                <span className="text-lg font-black">{set.reps}<small className="text-gray-400 font-normal ml-1">reps</small></span>
              </div>
            </div>
          ))}
        </div>
      </main>

      <footer className="p-4 bg-white dark:bg-gray-800 border-t dark:border-gray-700">
        <button
          onClick={nextExercise}
          className="w-full p-4 bg-gray-900 dark:bg-blue-600 text-white font-black rounded-2xl flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-all"
        >
          {currentIndex === workout.exerciseIds.length - 1 ? (
            <>
              <CheckCircle size={24} />
              Finish Workout
            </>
          ) : (
            <>
              Next Exercise
              <ChevronRight size={24} />
            </>
          )}
        </button>
      </footer>
    </div>
  );
};

export default ActiveWorkoutPage;
