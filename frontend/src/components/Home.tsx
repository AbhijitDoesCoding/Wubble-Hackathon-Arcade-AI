import React from 'react';
import { Blocks } from 'lucide-react';

interface HomeProps {
  onSelectGame: (game: 'dodger') => void;
}

const Home: React.FC<HomeProps> = ({ onSelectGame }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-white">
      <h1 className="text-5xl font-bold mb-12 tracking-tighter">ARCADE AI</h1>
      
      <div className="flex flex-col gap-8 w-full max-w-md">
        <button 
          onClick={() => onSelectGame('dodger')}
          className="group relative flex flex-col items-center p-8 bg-zinc-900 border-2 border-zinc-800 rounded-2xl hover:border-blue-400 transition-all duration-300 transform hover:-translate-y-1"
        >
          <Blocks size={64} className="mb-4 text-zinc-400 group-hover:text-blue-400 transition-colors" />
          <span className="text-xl font-bold mb-2">DODGER</span>
          <span className="text-zinc-500 text-sm">Speed builds intensity</span>
        </button>
      </div>
    </div>
  );
};

export default Home;
