import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AddExerciseModal from '../components/AddExerciseModal';
import { PlusCircle, LogOut, Dumbbell, Play, Plus } from 'lucide-react';

interface Exercise {
  _id: string;
  name: string;
  muscleGroup: string;
}

interface Workout {
  _id: string;
  name: string;
  exerciseIds: Exercise[];
}

const HomePage: React.FC = () => {
  const { user, token, logout } = useAuth();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const exercisesRes = await axios.get('http://localhost:5001/api/exercises', config);
        setExercises(exercisesRes.data);
        const workoutsRes = await axios.get('http://localhost:5001/api/workouts', config);
        setWorkouts(workoutsRes.data);
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };
    if (token) fetchData();
  }, [token]);

  const groupedExercises = exercises.reduce((acc, ex) => {
    if (!acc[ex.muscleGroup]) acc[ex.muscleGroup] = [];
    acc[ex.muscleGroup].push(ex);
    return acc;
  }, {} as Record<string, Exercise[]>);

  return (
    <div className="p-6 max-w-md mx-auto space-y-8 pb-20">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Hey, {user?.name}!</h1>
          <p className="text-sm text-gray-500 font-medium">Ready to crush it today?</p>
        </div>
        <button onClick={logout} className="p-3 bg-gray-100 dark:bg-gray-800 rounded-2xl text-gray-500">
          <LogOut size={20} />
        </button>
      </header>

      {/* Workouts Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Dumbbell className="text-blue-600" size={20} />
            My Workouts
          </h2>
          <button 
            onClick={() => navigate('/create-workout')}
            className="text-blue-600 text-sm font-bold flex items-center gap-1 bg-blue-50 dark:bg-blue-900/30 py-1.5 px-3 rounded-lg"
          >
            <Plus size={16} />
            Create
          </button>
        </div>
        
        <div className="grid grid-cols-1 gap-4">
          {workouts.map(workout => (
            <div key={workout._id} className="bg-white dark:bg-gray-800 p-5 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg">{workout.name}</h3>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">{workout.exerciseIds.length} Exercises</p>
              </div>
              <button 
                onClick={() => navigate(`/workout/${workout._id}`)}
                className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 active:scale-90 transition-all"
              >
                <Play size={24} fill="currentColor" />
              </button>
            </div>
          ))}
          {workouts.length === 0 && (
            <div className="p-8 text-center bg-gray-100 dark:bg-gray-800/50 rounded-3xl text-gray-400 text-sm font-medium border-2 border-dashed border-gray-200 dark:border-gray-700">
              No saved workouts yet.
            </div>
          )}
        </div>
      </section>

      {/* Single Exercises Section */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold px-1">Quick Track</h2>
        <div className="space-y-4">
          <select
            className="w-full p-5 border-none rounded-3xl bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm focus:ring-4 focus:ring-blue-500/10 outline-none font-bold"
            onChange={(e) => navigate(`/exercise/${e.target.value}`)}
            defaultValue=""
          >
            <option value="" disabled>Select an exercise</option>
            {Object.keys(groupedExercises).sort().map(group => (
              <optgroup key={group} label={group}>
                {groupedExercises[group].map(ex => (
                  <option key={ex._id} value={ex._id}>{ex.name}</option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 p-5 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 font-black rounded-3xl shadow-xl active:scale-95 transition-all"
          >
            <PlusCircle size={24} />
            Add New Exercise
          </button>
        </div>
      </section>

      {isModalOpen && (
        <AddExerciseModal
          onClose={() => setIsModalOpen(false)}
          onAdded={(newEx) => {
            setExercises([...exercises, newEx]);
            setIsModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default HomePage;
