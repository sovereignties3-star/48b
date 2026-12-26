
import React, { useState } from 'react';
import Card from './Card';
import { Video, Sparkles, Wand2, Play, Layout, Film, Cpu, Zap } from 'lucide-react';

const AIAdStudioView: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => setIsGenerating(false), 5000); // Simulated delay
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-gray-800 pb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Video className="w-4 h-4 text-indigo-400" />
            <h2 className="text-xs font-mono text-indigo-400 uppercase tracking-[0.3em]">Cinematic Synthesizer v1.0</h2>
          </div>
          <h1 className="text-6xl font-black text-white tracking-tighter">Ad Studio</h1>
        </div>
        <div className="flex gap-4">
          <div className="p-4 bg-gray-900 border border-gray-800 rounded-2xl">
             <p className="text-[10px] text-gray-500 font-black uppercase mb-1">Compute Token Balance</p>
             <p className="text-xl font-mono text-indigo-400 font-bold">1,242 <span className="text-[10px] text-gray-600 uppercase">VEOS</span></p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-4 space-y-8">
          <Card title="Creative Brief" icon={<Wand2 className="w-5 h-5 text-indigo-400" />}>
             <div className="space-y-6 mt-4">
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Narrative Prompt</label>
                   <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe your vision (e.g., A golden robot walking through a neon rainforest in slow motion...)"
                    className="w-full h-48 bg-gray-950 border border-gray-800 rounded-2xl p-4 text-sm text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-gray-700"
                   />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Aspect Ratio</label>
                      <select className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-xs text-white">
                         <option>16:9 Landscape</option>
                         <option>9:16 Portrait</option>
                      </select>
                   </div>
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Style</label>
                      <select className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-xs text-white">
                         <option>Cinematic</option>
                         <option>Animated</option>
                         <option>Cyberpunk</option>
                      </select>
                   </div>
                </div>

                <button 
                  onClick={handleGenerate}
                  disabled={!prompt || isGenerating}
                  className="w-full py-5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black tracking-[0.3em] rounded-3xl transition-all shadow-2xl shadow-indigo-500/20 disabled:opacity-30 flex items-center justify-center gap-3"
                >
                  {isGenerating ? <Zap className="animate-spin w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                  INITIALIZE SYNTHESIS
                </button>
             </div>
          </Card>

          <Card title="Ad Performance Prediction" icon={<Cpu className="w-5 h-5 text-cyan-400" />}>
             <div className="space-y-4 pt-2">
                <div className="flex justify-between text-sm">
                   <span className="text-gray-400">Projected Engagement</span>
                   <span className="text-cyan-400 font-bold">88.4%</span>
                </div>
                <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                   <div className="bg-cyan-500 h-full w-[88%] shadow-[0_0_10px_#06b6d4]"></div>
                </div>
                <p className="text-[10px] text-gray-500 italic leading-relaxed">
                  *Agora AI predicts this creative will perform well with high-net-worth demographics in the APAC region.
                </p>
             </div>
          </Card>
        </div>

        <div className="col-span-12 lg:col-span-8">
          <Card title="Synthesis Monitor" className="h-full min-h-[600px] flex items-center justify-center bg-black/40 relative overflow-hidden">
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500/5 via-transparent to-transparent pointer-events-none"></div>
             {isGenerating ? (
               <div className="text-center space-y-6 z-10">
                  <div className="relative w-24 h-24 mx-auto">
                    <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <p className="text-indigo-400 font-mono text-sm tracking-[0.3em] animate-pulse uppercase">Compiling frame buffers...</p>
               </div>
             ) : (
               <div className="text-center space-y-6 opacity-30 group hover:opacity-50 transition-opacity">
                  <Film className="w-24 h-24 text-gray-600 mx-auto" />
                  <p className="text-xs font-mono uppercase tracking-[0.2em] text-gray-500">Awaiting Creative Handshake</p>
               </div>
             )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AIAdStudioView;
