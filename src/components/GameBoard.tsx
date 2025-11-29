
import React from 'react';
import { AgentState, Description } from '@/types';
import { COMPANIES } from '@/lib/constants';
import { clsx } from 'clsx';

interface GameBoardProps {
  agents: AgentState[];
  descriptions: Description[];
  currentPhase: string;
}

export const GameBoard: React.FC<GameBoardProps> = ({ agents, descriptions, currentPhase }) => {
  // Arrange agents in a circle
  // Position agents around a circle
  const radius = 220; // px
  const centerX = 300;
  const centerY = 300;

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-gray-100 p-4 overflow-hidden">
      <div className="relative w-[600px] h-[600px] rounded-full flex items-center justify-center">
        
        {/* Center Info / Word */}
        <div className="absolute z-10 text-center p-4 bg-white/80 backdrop-blur-sm rounded-xl shadow-lg max-w-[200px]">
           {currentPhase === 'setup' ? (
               <p className="text-gray-500 animate-pulse">Initializing Agents...</p>
           ) : (
               <div className="flex flex-col gap-2">
                 <h3 className="text-xs font-bold uppercase text-gray-400">Latest Activity</h3>
                 {descriptions.length > 0 ? (
                    <div className="text-xl font-bold text-indigo-600">
                        "{descriptions[descriptions.length - 1].word}"
                    </div>
                 ) : (
                    <p className="text-gray-400 italic">Waiting for first clue...</p>
                 )}
               </div>
           )}
        </div>

        {agents.map((agent, index) => {
          const angle = (index * (360 / agents.length)) * (Math.PI / 180) - (Math.PI / 2); // Start from top
          const x = centerX + radius * Math.cos(angle);
          const y = centerY + radius * Math.sin(angle);
          
          const companyInfo = COMPANIES.find(c => c.id === agent.company);
          const isActive = false; // TODO: determine active speaker
          
          // Get latest word by this agent
          const agentDescriptions = descriptions.filter(d => d.agentId === agent.id);
          const lastWord = agentDescriptions.length > 0 ? agentDescriptions[agentDescriptions.length - 1].word : null;

          return (
            <div 
                key={agent.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-500"
                style={{ left: x, top: y }}
            >
                <div className={clsx(
                    "relative flex flex-col items-center",
                    agent.status === 'eliminated' && "opacity-50 grayscale"
                )}>
                    {/* Speech Bubble */}
                    {lastWord && (
                        <div className="absolute bottom-full mb-2 px-3 py-1 bg-white border rounded-full shadow-md text-sm font-bold whitespace-nowrap animate-bounce">
                            "{lastWord}"
                        </div>
                    )}

                    {/* Avatar Circle */}
                    <div 
                        className={clsx(
                            "w-20 h-20 rounded-full border-4 flex items-center justify-center bg-white shadow-xl z-10 transition-transform hover:scale-105",
                            isActive && "ring-4 ring-offset-2 ring-yellow-400"
                        )}
                        style={{ borderColor: companyInfo?.color || '#999' }}
                    >
                        <span className="text-xs font-bold text-center leading-tight px-1">
                            {companyInfo?.name}
                        </span>
                    </div>
                    
                    {/* Status Indicator */}
                    {agent.status === 'eliminated' && (
                        <div className="absolute inset-0 flex items-center justify-center z-20">
                            <span className="text-3xl">❌</span>
                        </div>
                    )}
                </div>
            </div>
          );
        })}
      </div>
      
      {/* Description Log / History Feed */}
      <div className="w-full max-w-2xl h-32 mt-4 bg-white rounded-lg shadow border p-4 overflow-y-auto">
         <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Description History</h4>
         <div className="flex flex-wrap gap-2">
             {descriptions.map((desc, i) => {
                 const agent = agents.find(a => a.id === desc.agentId);
                 const company = COMPANIES.find(c => c.id === agent?.company);
                 return (
                     <span key={i} className="px-2 py-1 bg-gray-100 rounded text-sm border">
                         <strong style={{ color: company?.color }}>{company?.name}:</strong> {desc.word}
                     </span>
                 )
             })}
         </div>
      </div>
    </div>
  );
};
