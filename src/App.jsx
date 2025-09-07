import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three'; // ✅ import instead of relying on global THREE

const choices = [
  { name: 'stone', beats: 'scissors' },
  { name: 'paper', beats: 'stone' },
  { name: 'scissors', beats: 'paper' },
];

const ThreeDModel = ({ modelType, cameraZoom = 3, animationState = 'idle' }) => {
  const mountRef = useRef(null);
  const modelRef = useRef();

  useEffect(() => {
    const currentMount = mountRef.current;

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      currentMount.clientWidth / currentMount.clientHeight,
      0.1,
      1000
    );
    camera.position.z = cameraZoom;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    currentMount.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.8));
    const pointLight = new THREE.PointLight(0xffffff, 1.0, 100);
    pointLight.position.set(5, 10, 7.5);
    scene.add(pointLight);

    // --- Models ---
    const createStone = () => {
      const geometry = new THREE.IcosahedronGeometry(1, 4);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0xadb5bd,
        roughness: 0.6,
        metalness: 0.2,
        clearcoat: 0.8,
        clearcoatRoughness: 0.3,
        emissive: 0x495057,
        emissiveIntensity: 0.1,
      });
      return new THREE.Mesh(geometry, material);
    };

    const createPaper = () => {
      const geometry = new THREE.PlaneGeometry(1.8, 2.2, 32, 32);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        roughness: 0.8,
        metalness: 0.1,
        transparent: true,
        opacity: 0.9,
      });
      return new THREE.Mesh(geometry, material);
    };

    const createScissors = () => {
      const group = new THREE.Group();
      const bladeMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xe9ecef,
        roughness: 0.1,
        metalness: 1.0,
        clearcoat: 1.0,
      });
      const handleMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x0077bb,
        roughness: 0.3,
        metalness: 0.1,
      });

      const bladeShape = new THREE.Shape()
        .moveTo(0, 0)
        .lineTo(0.2, 0.1)
        .lineTo(1.5, 0)
        .lineTo(0.2, -0.1)
        .lineTo(0, 0);

      const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelSize: 0.01,
        bevelSegments: 2,
      });

      const handleGeom = new THREE.TorusGeometry(0.3, 0.1, 16, 100);

      const topPart = new THREE.Group();
      const blade1 = new THREE.Mesh(bladeGeom, bladeMaterial);
      const handle1 = new THREE.Mesh(handleGeom, handleMaterial);
      handle1.position.x = -0.3;
      topPart.add(blade1, handle1);
      topPart.userData.part = 'top';

      const bottomPart = topPart.clone();
      bottomPart.userData.part = 'bottom';
      bottomPart.scale.y = -1;

      const screwGeom = new THREE.CylinderGeometry(0.05, 0.05, 0.1, 32);
      const screw = new THREE.Mesh(screwGeom, bladeMaterial);
      screw.rotation.x = Math.PI / 2;

      group.add(topPart, bottomPart, screw);
      group.scale.set(0.7, 0.7, 0.7);
      return group;
    };

    let model;
    if (modelType === 'stone') model = createStone();
    else if (modelType === 'paper') model = createPaper();
    else model = createScissors();

    modelRef.current = model;
    scene.add(model);

    // Animation loop
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      if (model) {
        model.rotation.y += 0.005;

        if (modelType === 'paper') {
          model.rotation.x = Math.sin(elapsedTime * 1.5) * 0.1;
        } else {
          model.rotation.x = Math.sin(elapsedTime * 0.5) * 0.1;
        }

        const targetScale =
          animationState === 'lose' ? 0.8 : 1.0;
        model.scale.lerp(
          new THREE.Vector3(targetScale, targetScale, targetScale),
          0.1
        );
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!currentMount) return;
      camera.aspect =
        currentMount.clientWidth / currentMount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(
        currentMount.clientWidth,
        currentMount.clientHeight
      );
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      currentMount.removeChild(renderer.domElement);
      // Proper cleanup
      renderer.dispose();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
            if (Array.isArray(object.material)) {
                object.material.forEach(material => material.dispose());
            } else {
                object.material.dispose();
            }
        }
      });
    };
  }, [modelType, cameraZoom, animationState]);

  // Scissor snip animation
  useEffect(() => {
    if (modelRef.current && animationState === 'win' && modelType === 'scissors') {
        const topPart = modelRef.current.children.find(c => c.userData.part === 'top');
        const bottomPart = modelRef.current.children.find(c => c.userData.part === 'bottom');
        if (topPart && bottomPart) {
            const animateSnip = (startTime) => {
                const elapsed = (Date.now() - startTime) / 150;
                if (elapsed > 1) {
                    topPart.rotation.z = 0; bottomPart.rotation.z = 0;
                    return;
                }
                const angle = Math.sin(elapsed * Math.PI) * 0.4;
                topPart.rotation.z = -angle;
                bottomPart.rotation.z = -angle;
                requestAnimationFrame(() => animateSnip(startTime));
            };
            animateSnip(Date.now());
        }
    }
  }, [animationState, modelType]);


  return <div ref={mountRef} className="w-full h-full" />;
};


// ✅ Main App Component Restored
function App() {
  const [playerChoice, setPlayerChoice] = useState(null);
  const [computerChoice, setComputerChoice] = useState(null);
  const [result, setResult] = useState(null);
  const [scores, setScores] = useState({ player: 0, computer: 0 });
  const [isAnimating, setIsAnimating] = useState(false);

  const handlePlayerChoice = (choiceName) => {
    if (isAnimating) return;
    const playerSelection = choices.find(c => c.name === choiceName);
    setPlayerChoice(playerSelection);
    setComputerChoice(null);
    setResult(null);
    setIsAnimating(true);
  };

  useEffect(() => {
    if (isAnimating) {
      const timer = setTimeout(() => {
        const computerSelection = choices[Math.floor(Math.random() * choices.length)];
        setComputerChoice(computerSelection);
        if (playerChoice.name === computerSelection.name) setResult('draw');
        else if (playerChoice.beats === computerSelection.name) {
          setResult('win');
          setScores(prev => ({ ...prev, player: prev.player + 1 }));
        } else {
          setResult('lose');
          setScores(prev => ({ ...prev, computer: prev.computer + 1 }));
        }
        setIsAnimating(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isAnimating, playerChoice]);

  const resetGame = () => {
    setPlayerChoice(null);
    setComputerChoice(null);
    setResult(null);
    setScores({ player: 0, computer: 0 });
    setIsAnimating(false);
  };
  
  const getResultText = () => {
    if (isAnimating && playerChoice) return "Computer is choosing...";
    if (result === 'win') return 'You Win!';
    if (result === 'lose') return 'You Lose!';
    if (result === 'draw') return "It's a Draw!";
    return "Make your move!";
  };

  let playerAnimationState = result === 'win' ? 'win' : result === 'lose' ? 'lose' : result === 'draw' ? 'draw' : 'idle';
  let computerAnimationState = result === 'lose' ? 'win' : result === 'win' ? 'lose' : result === 'draw' ? 'draw' : 'idle';

  const ChoiceCard = ({ title, choice, animationState }) => (
    <div className="flex flex-col items-center gap-4">
      <h2 className="text-xl font-semibold text-slate-700">{title}</h2>
      <div className={`w-32 h-32 md:w-40 md:h-40 rounded-full bg-white/60 backdrop-blur-sm border border-slate-300 flex items-center justify-center transition-all duration-300 shadow-md
        ${animationState === 'win' ? 'shadow-lg shadow-green-500/50 border-green-500' : ''}
        ${animationState === 'lose' ? 'shadow-lg shadow-red-500/50 border-red-500' : ''}
        ${animationState === 'draw' ? 'shadow-lg shadow-yellow-500/50 border-yellow-500' : ''}
      `}>
        {choice ? (
          <ThreeDModel modelType={choice.name} animationState={animationState} />
        ) : isAnimating && title.startsWith('CPU') ? (
            <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-slate-400"></div>
        ) : (
          <div className="text-4xl font-bold text-slate-400 flex items-center justify-center">?</div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-slate-900 bg-slate-200 flex flex-col items-center justify-center font-sans p-4 space-y-8 isolate overflow-hidden">
      <header className="text-center">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-700">Stone Paper Scissors: 3D</h1>
        <p className="text-slate-600 mt-2">The classic game, reimagined.</p>
      </header>

      <main className="w-full max-w-3xl mx-auto flex flex-col items-center space-y-8 z-10">
        <div className="flex justify-around w-full max-w-sm bg-white/60 backdrop-blur-sm border border-slate-300 p-4 rounded-xl shadow-md">
          <div className="text-center">
            <div className="text-lg font-medium text-cyan-700">Player</div>
            <div className="text-4xl font-bold">{scores.player}</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-medium text-slate-600">Computer</div>
            <div className="text-4xl font-bold">{scores.computer}</div>
          </div>
        </div>

        <div className="flex justify-around items-center w-full">
          <ChoiceCard title="You Picked" choice={playerChoice} animationState={playerAnimationState} />
          <div className="text-4xl font-bold text-slate-500 p-4">VS</div>
          <ChoiceCard title="CPU Picked" choice={computerChoice} animationState={computerAnimationState} />
        </div>

        <div className="h-12 flex items-center justify-center">
          <h2 className={`text-3xl font-bold transition-all duration-300 
            ${isAnimating ? 'animate-pulse text-slate-500' : ''} 
            ${result === 'win' ? 'text-green-600' : ''}
            ${result === 'lose' ? 'text-red-600' : ''}
            ${result === 'draw' ? 'text-yellow-600' : ''}
          `}>
            {getResultText()}
          </h2>
        </div>
        
        <div className="flex items-center justify-center gap-4 md:gap-8">
          {choices.map((choice) => (
            <button
              key={choice.name}
              onClick={() => handlePlayerChoice(choice.name)}
              disabled={isAnimating}
              className="group w-24 h-24 md:w-28 md:h-28 p-2 bg-white/60 backdrop-blur-sm border border-slate-300 rounded-full hover:border-cyan-500 hover:shadow-lg hover:shadow-cyan-500/30 shadow-md transition-all duration-300 transform hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              aria-label={`Choose ${choice.name}`}
            >
              <ThreeDModel modelType={choice.name} cameraZoom={4} />
            </button>
          ))}
        </div>
      </main>

      <footer className="pt-4 z-10">
        <button
          onClick={resetGame}
          className="px-6 py-2 bg-white/60 backdrop-blur-sm border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors duration-300 shadow-sm"
        >
          Reset Game
        </button>
      </footer>
    </div>
  );
}

export default App; // ✅ Added default export

