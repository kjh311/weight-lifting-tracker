import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { X } from 'lucide-react';

interface AddExerciseModalProps {
  onClose: () => void;
  onAdded: (exercise: any) => void;
}

const API_URL = 'http://localhost:5001/api';
const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

const AddExerciseModal: React.FC<AddExerciseModalProps> = ({ onClose, onAdded }) => {
  const { token } = useAuth();
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState(MUSCLE_GROUPS[0]);
  const [targetReps, setTargetReps] = useState(10);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/exercises`, 
        { name, muscleGroup, targetReps },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      onAdded(res.data);
    } catch (err) {
      console.error('Error adding exercise:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-sm p-8 shadow-2xl relative border border-gray-100 dark:border-gray-700 animate-in zoom-in-95">
        <button onClick={onClose} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600">
          <X size={24} />
        </button>

        <h2 className="text-2xl font-black mb-8">New Exercise</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Exercise Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Deadlift"
              className="w-full p-4 bg-gray-50 dark:bg-gray-700 rounded-2xl border-none outline-none focus:ring-4 focus:ring-blue-500/10 font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Muscle</label>
              <select
                value={muscleGroup}
                onChange={(e) => setMuscleGroup(e.target.value)}
                className="w-full p-4 bg-gray-50 dark:bg-gray-700 rounded-2xl border-none outline-none focus:ring-4 focus:ring-blue-500/10 font-bold"
              >
                {MUSCLE_GROUPS.map(group => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Target Reps</label>
              <input
                type="number"
                value={targetReps}
                onChange={(e) => setTargetReps(Number(e.target.value))}
                className="w-full p-4 bg-gray-50 dark:bg-gray-700 rounded-2xl border-none outline-none focus:ring-4 focus:ring-blue-500/10 font-bold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full p-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition-all"
          >
            Create
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddExerciseModal;
