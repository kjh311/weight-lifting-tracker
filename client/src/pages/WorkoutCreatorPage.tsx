import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Plus, Trash2, Save } from 'lucide-react';

interface Exercise {
  _id: string;
  name: string;
  muscleGroup: string;
}

const WorkoutCreatorPage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);

  useEffect(() => {
    const fetchExercises = async () => {
      try {
        const res = await axios.get('http://localhost:5001/api/exercises', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setExercises(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchExercises();
  }, [token]);

  const addExercise = (ex: Exercise) => {
    setSelectedExercises([...selectedExercises, ex]);
  };

  const removeExercise = (index: number) => {
    const newList = [...selectedExercises];
    newList.splice(index, 1);
    setSelectedExercises(newList);
  };

  const handleSave = async () => {
    if (!name || selectedExercises.length === 0) return;
    try {
      await axios.post('http://localhost:5001/api/workouts', 
        { name, exerciseIds: selectedExercises.map(e => e._id) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate('/');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 dark:bg-gray-900">
      <header className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <button onClick={() => navigate('/')} className="p-2 -ml-2 text-gray-500">
          <ChevronLeft size={28} />
        </button>
        <h1 className="text-xl font-bold">New Workout</h1>
        <button onClick={handleSave} className="text-blue-600 font-bold flex items-center gap-1">
          <Save size={20} />
          Save
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-6 pb-20">
        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-500 uppercase tracking-wider">Workout Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Leg Day"
            className="w-full p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 outline-none focus:ring-2 focus:ring-blue-500 font-bold"
          />
        </div>

        <div className="space-y-4">
          <label className="text-sm font-bold text-gray-500 uppercase tracking-wider">Exercises Sequence</label>
          {selectedExercises.map((ex, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 flex items-center justify-center bg-blue-100 text-blue-600 rounded-full text-xs font-bold">{index + 1}</span>
                <span className="font-bold">{ex.name}</span>
              </div>
              <button onClick={() => removeExercise(index)} className="text-red-500 p-1">
                <Trash2 size={20} />
              </button>
            </div>
          ))}

          {selectedExercises.length === 0 && (
            <div className="p-8 text-center border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl text-gray-400 font-medium">
              No exercises added yet. Select from below.
            </div>
          )}
        </div>

        <div className="pt-6 space-y-4">
          <label className="text-sm font-bold text-gray-500 uppercase tracking-wider">Available Exercises</label>
          <div className="grid grid-cols-1 gap-3">
            {exercises.map(ex => (
              <button
                key={ex._id}
                onClick={() => addExercise(ex)}
                className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 transition-all text-left"
              >
                <div>
                  <div className="font-bold">{ex.name}</div>
                  <div className="text-xs text-blue-600">{ex.muscleGroup}</div>
                </div>
                <Plus size={20} className="text-blue-600" />
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default WorkoutCreatorPage;
