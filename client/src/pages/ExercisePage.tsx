import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { ChevronLeft, Info, Plus } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Set {
  _id: string;
  weight: number;
  reps: number;
  date: string;
}

interface Exercise {
  _id: string;
  name: string;
  muscleGroup: string;
  targetReps: number;
}

const ExercisePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sets, setSets] = useState<Set[]>([]);
  const [recommendation, setRecommendation] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'log' | 'history'>('log');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`http://localhost:5001/api/exercises/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setExercise(res.data.exercise);
        setSets(res.data.sets);
        setRecommendation(res.data.recommendation);
        if (res.data.recommendation > 0) setWeight(res.data.recommendation.toString());
      } catch (err) {
        console.error('Error fetching exercise data:', err);
      }
    };
    fetchData();
  }, [id, token]);

  const handleAddSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weight || !reps) return;
    try {
      const res = await axios.post(`http://localhost:5001/api/sets`, 
        { exerciseId: id, weight: Number(weight), reps: Number(reps) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSets([...sets, res.data]);
      setReps('');
    } catch (err) {
      console.error('Error adding set:', err);
    }
  };

  const chartData = sets.map(s => ({
    date: new Date(s.date).toLocaleDateString(),
    weight: s.weight,
    reps: s.reps
  }));

  return (
    <div className="flex flex-col h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      <header className="flex items-center gap-4 p-4 bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <button onClick={() => navigate('/')} className="p-2 -ml-2 text-gray-500 hover:text-blue-600">
          <ChevronLeft size={28} />
        </button>
        <div>
          <h1 className="text-xl font-black text-gray-900 dark:text-gray-100">{exercise?.name}</h1>
          <span className="text-xs text-blue-600 font-bold uppercase tracking-wider">{exercise?.muscleGroup}</span>
        </div>
      </header>

      <div className="flex p-1.5 bg-gray-200 dark:bg-gray-800 mx-4 mt-4 rounded-2xl">
        <button
          onClick={() => setActiveTab('log')}
          className={`flex-1 py-3 rounded-xl font-bold transition-all ${
            activeTab === 'log' ? 'bg-white dark:bg-gray-700 text-blue-600 shadow-sm' : 'text-gray-500'
          }`}
        >
          Track
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-3 rounded-xl font-bold transition-all ${
            activeTab === 'history' ? 'bg-white dark:bg-gray-700 text-blue-600 shadow-sm' : 'text-gray-500'
          }`}
        >
          Progress
        </button>
      </div>

      <main className="flex-1 overflow-y-auto p-4 pb-20">
        {activeTab === 'log' ? (
          <div className="space-y-6">
            {recommendation > 0 && (
              <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-2xl border border-blue-100 dark:border-blue-800 flex items-start gap-3">
                <Info className="text-blue-600 shrink-0" size={20} />
                <div>
                  <p className="text-sm font-bold text-blue-800 dark:text-blue-300">Smart Recommendation</p>
                  <p className="text-xs text-blue-600 dark:text-blue-400">Try <strong>{recommendation} lbs</strong> for <strong>{exercise?.targetReps} reps</strong>.</p>
                </div>
              </div>
            )}

            <form onSubmit={handleAddSet} className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-md border border-gray-100 dark:border-gray-700">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Weight (lbs)</label>
                  <input
                    type="number"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="w-full p-4 text-2xl font-black bg-gray-50 dark:bg-gray-700 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Reps</label>
                  <input
                    type="number"
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    className="w-full p-4 text-2xl font-black bg-gray-50 dark:bg-gray-700 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full p-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <Plus size={24} />
                Log Set
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="font-bold px-2">Recent Sets</h3>
              {sets.slice().reverse().map((set, i) => (
                <div key={set._id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
                  <span className="font-bold text-gray-400">Set {sets.length - i}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-black">{set.weight}<small className="ml-1 text-gray-400 font-normal">lbs</small></span>
                    <span className="text-lg font-black">{set.reps}<small className="ml-1 text-gray-400 font-normal">reps</small></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl shadow-md h-96 border border-gray-100 dark:border-gray-700">
            <h3 className="font-black mb-6 px-2">Progress Chart</h3>
            <ResponsiveContainer width="100%" height="80%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="date" hide />
                <YAxis yAxisId="left" orientation="left" stroke="#2563eb" />
                <YAxis yAxisId="right" orientation="right" stroke="#10b981" />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                />
                <Legend verticalAlign="top" height={36}/>
                <Line yAxisId="left" type="monotone" dataKey="weight" name="Weight (lbs)" stroke="#2563eb" strokeWidth={4} dot={{ r: 4 }} activeDot={{ r: 8 }} />
                <Line yAxisId="right" type="monotone" dataKey="reps" name="Reps" stroke="#10b981" strokeWidth={4} dot={{ r: 4 }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </main>
    </div>
  );
};

export default ExercisePage;
