import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, Cpu, Activity, Plus, Play, RotateCcw, Zap, Database, Download, Sun, Eye, EyeOff } from 'lucide-react';

// Types
interface Device {
  id: string;
  name: string;
  ip: string;
  mac: string;
  x: number;
  y: number;
}

interface ARPEntry {
  ip: string;
  mac: string;
  timestamp: string;
}

interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

interface Packet {
  id: string;
  from: string;
  to: string;
  type: 'arp-request' | 'arp-reply' | 'rarp-request' | 'rarp-reply';
  progress: number;
}

// Utility functions
const generateRandomIP = (existingIPs: string[] = []) => {
  let ip;
  do {
    const lastOctet = Math.floor(Math.random() * 240) + 10;
    ip = `192.168.1.${lastOctet}`;
  } while (existingIPs.includes(ip));
  return ip;
};

const generateRandomMAC = (existingMACs: string[] = []) => {
  let mac;
  do {
    const hexDigits = '0123456789ABCDEF';
    mac = Array.from({ length: 6 }, () => 
      Array.from({ length: 2 }, () => hexDigits[Math.floor(Math.random() * 16)]).join('')
    ).join(':');
  } while (existingMACs.includes(mac));
  return mac;
};

const App = () => {
  const [screen, setScreen] = useState<'title' | 'main'>('title');
  const [mode, setMode] = useState<'arp' | 'rarp'>('arp');
  const [theme, setTheme] = useState<'cyan' | 'green' | 'amber'>('cyan');
  const [devices, setDevices] = useState<Device[]>([]);
  const [hubPosition] = useState({ x: 50, y: 50 });
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [arpCache, setArpCache] = useState<ARPEntry[]>([]);
  const [activityLog, setActivityLog] = useState<LogEntry[]>([]);
  const [packets, setPackets] = useState<Packet[]>([]);
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [simulationSpeed, setSimulationSpeed] = useState(1);
  const [showGuidance, setShowGuidance] = useState(false);
  const [guidanceMessage, setGuidanceMessage] = useState('');
  const [showDatabase, setShowDatabase] = useState(false);
  const [packetCount, setPacketCount] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [showControlPanel, setShowControlPanel] = useState(true);
  const [simulationComplete, setSimulationComplete] = useState(false);
  const [waitingToStart, setWaitingToStart] = useState(false);
  const [pendingSimulation, setPendingSimulation] = useState<{mode: 'arp' | 'rarp', sourceId: string, targetId?: string} | null>(null);

  // Theme colors
  const themes = {
    cyan: {
      primary: '#00D9FF',
      secondary: '#0A4D5C',
      accent: '#00FFA3',
      warning: '#FFD700',
      error: '#FF4444',
      bg: '#0A0E17',
      panel: '#131821'
    },
    green: {
      primary: '#00FF41',
      secondary: '#0D3B1A',
      accent: '#39FF14',
      warning: '#FFD700',
      error: '#FF4444',
      bg: '#0A0A0A',
      panel: '#0F0F0F'
    },
    amber: {
      primary: '#FFA500',
      secondary: '#4D3300',
      accent: '#FFD700',
      warning: '#FF8C00',
      error: '#FF4444',
      bg: '#1A1100',
      panel: '#221A00'
    }
  };

  const currentTheme = themes[theme];

  // Initialize default devices
  useEffect(() => {
    const defaultDevices: Device[] = [
      { id: 'pc1', name: 'Workstation-Alpha', ip: '192.168.1.10', mac: '00:1A:2B:3C:4D:5E', x: 50, y: 15 },
      { id: 'pc2', name: 'Server-Beta', ip: '192.168.1.20', mac: 'AA:BB:CC:DD:EE:FF', x: 85, y: 30 },
      { id: 'pc3', name: 'Terminal-Gamma', ip: '192.168.1.30', mac: '11:22:33:44:55:66', x: 85, y: 70 },
      { id: 'pc4', name: 'Node-Delta', ip: '192.168.1.40', mac: '77:88:99:AA:BB:CC', x: 50, y: 85 },
      { id: 'pc5', name: 'Client-Epsilon', ip: '192.168.1.50', mac: 'DD:EE:FF:00:11:22', x: 15, y: 70 },
      { id: 'pc6', name: 'Host-Zeta', ip: '192.168.1.60', mac: '33:44:55:66:77:88', x: 15, y: 30 }
    ];
    setDevices(defaultDevices);
    
    addLog('System initialized. Network topology loaded.', 'success');
    showGuidanceBox('Welcome to the ARP/RARP Network Simulator! Select a device to begin, or click "Begin Simulation" to start an automated demo.');
  }, []);

  // Add log entry
  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    const newLog: LogEntry = {
      id: `log-${Date.now()}-${Math.random()}`,
      timestamp: new Date().toLocaleTimeString(),
      message,
      type
    };
    setActivityLog(prev => [newLog, ...prev].slice(0, 50));
  };

  // Show guidance box
  const showGuidanceBox = (message: string) => {
    setGuidanceMessage(message);
    setShowGuidance(true);
  };

  // Handle guidance continue
  const handleGuidanceContinue = () => {
    setShowGuidance(false);
    setGuidanceMessage('');
    
    // If there's a pending simulation, start it now
    if (waitingToStart && pendingSimulation) {
      setWaitingToStart(false);
      setSimulationRunning(true);
      setSimulationComplete(false);
      setStartTime(Date.now());
      setShowControlPanel(false);
      
      if (pendingSimulation.mode === 'arp' && pendingSimulation.targetId) {
        const target = devices.find(d => d.id === pendingSimulation.targetId);
        if (target) {
          sendARPRequest(pendingSimulation.sourceId, target.ip);
        }
      } else if (pendingSimulation.mode === 'rarp') {
        sendRARPRequest(pendingSimulation.sourceId);
      }
      
      setPendingSimulation(null);
    }
  };

  // Add device
  const addDevice = () => {
    const existingIPs = devices.map(d => d.ip);
    const existingMACs = devices.map(d => d.mac);
    
    const newDevice: Device = {
      id: `pc${devices.length + 1}`,
      name: `Device-${String.fromCharCode(65 + devices.length)}`,
      ip: generateRandomIP(existingIPs),
      mac: generateRandomMAC(existingMACs),
      x: Math.random() * 60 + 20,
      y: Math.random() * 60 + 20
    };
    
    setDevices([...devices, newDevice]);
    addLog(`Device ${newDevice.name} added to network`, 'success');
  };

  // Remove device
  const removeDevice = (id: string) => {
    if (devices.length <= 2) {
      showGuidanceBox('Cannot remove device. Network needs at least 2 devices.');
      return;
    }
    setDevices(devices.filter(d => d.id !== id));
    if (selectedDevice === id) setSelectedDevice(null);
    addLog(`Device removed from network`, 'warning');
  };

  // Update device
  const updateDevice = (id: string, updates: Partial<Device>) => {
    setDevices(devices.map(d => d.id === id ? { ...d, ...updates } : d));
    addLog(`Device ${id} configuration updated`, 'info');
  };

  // Randomize device addresses
  const randomizeDevice = (id: string) => {
    const existingIPs = devices.filter(d => d.id !== id).map(d => d.ip);
    const existingMACs = devices.filter(d => d.id !== id).map(d => d.mac);
    
    updateDevice(id, {
      ip: generateRandomIP(existingIPs),
      mac: generateRandomMAC(existingMACs)
    });
  };

  // Send ARP request
  const sendARPRequest = (sourceId: string, targetIP: string) => {
    const source = devices.find(d => d.id === sourceId);
    if (!source) return;

    setPacketCount(prev => prev + 1);
    addLog(`${source.name} broadcasting ARP request for ${targetIP}`, 'info');

    const broadcastPackets = devices.map((device, index) => ({
      id: `packet-${Date.now()}-${index}`,
      from: sourceId,
      to: device.id,
      type: 'arp-request' as const,
      progress: 0
    }));

    setPackets(broadcastPackets);

    setTimeout(() => {
      const targetDevice = devices.find(d => d.ip === targetIP);
      if (targetDevice) {
        const replyPacket: Packet = {
          id: `packet-reply-${Date.now()}`,
          from: targetDevice.id,
          to: sourceId,
          type: 'arp-reply',
          progress: 0
        };
        
        setPackets([replyPacket]);
        addLog(`${targetDevice.name} (${targetIP}) replying with MAC ${targetDevice.mac}`, 'success');
        
        setTimeout(() => {
          setPackets([]);
          const newEntry: ARPEntry = {
            ip: targetDevice.ip,
            mac: targetDevice.mac,
            timestamp: new Date().toLocaleTimeString()
          };
          setArpCache(prev => [...prev.filter(e => e.ip !== targetIP), newEntry]);
          addLog(`ARP cache updated: ${targetIP} -> ${targetDevice.mac}`, 'success');
          setSimulationComplete(true);
          setSimulationRunning(false);
          showGuidanceBox(`Resolution Complete! The MAC address for ${targetIP} is ${targetDevice.mac}. This mapping has been cached for future use. Click the toggle button in the header to view controls and logs.`);
        }, 2000 / simulationSpeed);
      } else {
        setPackets([]);
        addLog(`No device found with IP ${targetIP}`, 'error');
        setSimulationComplete(true);
        setSimulationRunning(false);
        showGuidanceBox(`ARP Request Failed: No device on the network has IP address ${targetIP}.`);
      }
    }, 2000 / simulationSpeed);
  };

  // Send RARP request
  const sendRARPRequest = (sourceId: string) => {
    const source = devices.find(d => d.id === sourceId);
    if (!source) return;

    setPacketCount(prev => prev + 1);
    addLog(`${source.name} sending RARP request (MAC: ${source.mac})`, 'info');

    const rarpPacket: Packet = {
      id: `packet-rarp-${Date.now()}`,
      from: sourceId,
      to: 'hub',
      type: 'rarp-request',
      progress: 0
    };

    setPackets([rarpPacket]);

    setTimeout(() => {
      const existingIPs = devices.map(d => d.ip);
      const newIP = generateRandomIP(existingIPs);
      
      const replyPacket: Packet = {
        id: `packet-rarp-reply-${Date.now()}`,
        from: 'hub',
        to: sourceId,
        type: 'rarp-reply',
        progress: 0
      };
      
      setPackets([replyPacket]);
      addLog(`RARP Server assigning IP ${newIP} to MAC ${source.mac}`, 'success');
      
      setTimeout(() => {
        setPackets([]);
        updateDevice(sourceId, { ip: newIP });
        addLog(`Device ${source.name} configured with IP ${newIP}`, 'success');
        setSimulationComplete(true);
        setSimulationRunning(false);
        showGuidanceBox(`IP Assigned! ${source.name} has been assigned IP address ${newIP}. The device is now fully configured and online. Click the toggle button in the header to view controls and logs.`);
      }, 2000 / simulationSpeed);
    }, 2000 / simulationSpeed);
  };

  // Animate packets
  useEffect(() => {
    if (packets.length === 0) return;

    const interval = setInterval(() => {
      setPackets(prev => {
        const updated = prev.map(p => ({
          ...p,
          progress: Math.min(p.progress + (2 * simulationSpeed), 100)
        }));
        
        if (updated.every(p => p.progress >= 100)) {
          return [];
        }
        
        return updated;
      });
    }, 20);

    return () => clearInterval(interval);
  }, [packets, simulationSpeed]);

  // Begin automatic simulation
  const beginSimulation = () => {
    if (devices.length < 2) {
      showGuidanceBox('Add at least 2 devices to start simulation.');
      return;
    }

    const source = devices[0];
    const target = devices[1];
    
    setWaitingToStart(true);
    setPendingSimulation({
      mode: mode,
      sourceId: source.id,
      targetId: target.id
    });
    
    showGuidanceBox(`Starting ${mode.toUpperCase()} simulation. ${source.name} will communicate with ${target.name}. Click CONTINUE to begin the packet transfer.`);
  };

  // Reset simulation
  const resetSimulation = () => {
    setPackets([]);
    setArpCache([]);
    setActivityLog([]);
    setSelectedDevice(null);
    setSimulationRunning(false);
    setSimulationComplete(false);
    setPacketCount(0);
    setStartTime(null);
    addLog('Simulation reset', 'info');
    showGuidanceBox('Simulation has been reset. All caches cleared.');
  };

  // Export report as CSV
  const exportReport = () => {
    const duration = startTime ? ((Date.now() - startTime) / 1000).toFixed(2) : '0';
    
    const csvContent = [
      ['ARP/RARP Network Simulation Report'],
      ['Generated', new Date().toLocaleString()],
      ['Mode', mode.toUpperCase()],
      ['Duration (seconds)', duration],
      ['Packets Sent', packetCount.toString()],
      ['Devices', devices.length.toString()],
      [''],
      ['Device Configuration'],
      ['Name', 'IP Address', 'MAC Address'],
      ...devices.map(d => [d.name, d.ip, d.mac]),
      [''],
      ['ARP Cache'],
      ['IP Address', 'MAC Address', 'Timestamp'],
      ...arpCache.map(e => [e.ip, e.mac, e.timestamp]),
      [''],
      ['Activity Log'],
      ['Timestamp', 'Type', 'Message'],
      ...activityLog.slice(0, 50).map(l => [l.timestamp, l.type, l.message])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `arp_rarp_simulation_${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showGuidanceBox('Report downloaded as CSV file! Check your downloads folder.');
  };

  // Title screen
  if (screen === 'title') {
    return (
      <div className="fixed inset-0 flex items-center justify-center overflow-hidden" style={{ backgroundColor: currentTheme.bg }}>
        <div className="absolute inset-0">
          {Array.from({ length: 50 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 rounded-full"
              style={{ 
                backgroundColor: currentTheme.primary,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`
              }}
              animate={{
                y: [0, -30, 0],
                opacity: [0.2, 1, 0.2]
              }}
              transition={{
                duration: 3 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 2
              }}
            />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 text-center"
        >
          <motion.h1
            className="text-6xl md:text-8xl font-bold mb-4 font-mono"
            style={{ 
              color: currentTheme.primary,
              textShadow: `0 0 20px ${currentTheme.primary}, 0 0 40px ${currentTheme.primary}`
            }}
            animate={{
              textShadow: [
                `0 0 20px ${currentTheme.primary}, 0 0 40px ${currentTheme.primary}`,
                `0 0 30px ${currentTheme.primary}, 0 0 60px ${currentTheme.primary}`,
                `0 0 20px ${currentTheme.primary}, 0 0 40px ${currentTheme.primary}`
              ]
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            ARP & RARP
          </motion.h1>
          <motion.h2
            className="text-3xl md:text-5xl font-mono mb-12"
            style={{ color: currentTheme.accent }}
          >
            NEBULA SIMULATOR
          </motion.h2>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setScreen('main')}
            className="px-12 py-6 text-2xl font-mono font-bold rounded-lg"
            style={{
              backgroundColor: 'transparent',
              color: currentTheme.primary,
              border: `2px solid ${currentTheme.primary}`,
              boxShadow: `0 0 20px ${currentTheme.primary}`
            }}
          >
            BEGIN SIMULATION
          </motion.button>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 text-sm md:text-base"
            style={{ color: currentTheme.primary, opacity: 0.7 }}
          >
            A Visualization Made By Tanay Trivedi, Priyansh Saxena, Srishti Jain, Diksha Rathi
          </motion.p>
        </motion.div>
      </div>
    );
  }

  const getDevicePosition = (device: Device) => {
    return { x: device.x, y: device.y };
  };

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden font-mono" style={{ backgroundColor: currentTheme.bg, color: currentTheme.primary }}>
      <div className="absolute inset-0 pointer-events-none opacity-10" style={{
        backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.1) 2px, rgba(255,255,255,0.1) 4px)'
      }} />

      <header className="flex items-center justify-between px-6 py-4 border-b z-30 relative" style={{ 
        borderColor: currentTheme.primary + '40',
        backgroundColor: currentTheme.panel
      }}>
        <div className="flex items-center gap-3">
          <Network size={28} style={{ color: currentTheme.primary }} />
          <h1 className="text-xl font-bold">ARP/RARP NETWORK SIMULATOR</h1>
        </div>
        
        <div className="flex items-center gap-4">
          {(simulationRunning || simulationComplete) && (
            <button
              onClick={() => setShowControlPanel(!showControlPanel)}
              className="px-4 py-2 rounded flex items-center gap-2"
              style={{ 
                border: `2px solid ${currentTheme.accent}`, 
                backgroundColor: showControlPanel ? currentTheme.accent : 'transparent',
                color: showControlPanel ? currentTheme.bg : currentTheme.accent
              }}
              title="Toggle control panel"
            >
              {showControlPanel ? <EyeOff size={18} /> : <Eye size={18} />}
              <span className="hidden md:inline">{showControlPanel ? 'HIDE CONTROLS' : 'SHOW CONTROLS'}</span>
            </button>
          )}
          
          <button
            onClick={() => setTheme(theme === 'cyan' ? 'green' : theme === 'green' ? 'amber' : 'cyan')}
            className="p-2 rounded"
            style={{ border: `1px solid ${currentTheme.primary}` }}
            title="Toggle theme"
          >
            {theme === 'cyan' ? <Zap size={20} /> : theme === 'green' ? <Activity size={20} /> : <Sun size={20} />}
          </button>
          
          <button
            onClick={exportReport}
            className="px-4 py-2 rounded flex items-center gap-2"
            style={{ border: `1px solid ${currentTheme.primary}` }}
          >
            <Download size={18} />
            <span className="hidden md:inline">DOWNLOAD</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden flex-col md:flex-row relative">
        <AnimatePresence>
          {showControlPanel && (
            <motion.aside
              initial={{ x: -320, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -320, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="w-full md:w-80 border-r overflow-y-auto absolute md:relative z-20 h-full" 
              style={{ 
                borderColor: currentTheme.primary + '40',
                backgroundColor: currentTheme.panel
              }}
            >
          <div className="p-4 space-y-4">
            <div className="space-y-2">
              <label className="text-sm opacity-70">PROTOCOL MODE</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setMode('arp')}
                  className="flex-1 py-2 rounded font-bold"
                  style={{
                    backgroundColor: mode === 'arp' ? currentTheme.primary : 'transparent',
                    color: mode === 'arp' ? currentTheme.bg : currentTheme.primary,
                    border: `1px solid ${currentTheme.primary}`
                  }}
                >
                  ARP
                </button>
                <button
                  onClick={() => setMode('rarp')}
                  className="flex-1 py-2 rounded font-bold"
                  style={{
                    backgroundColor: mode === 'rarp' ? currentTheme.primary : 'transparent',
                    color: mode === 'rarp' ? currentTheme.bg : currentTheme.primary,
                    border: `1px solid ${currentTheme.primary}`
                  }}
                >
                  RARP
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm opacity-70">SIMULATION CONTROLS</label>
              <button
                onClick={beginSimulation}
                disabled={simulationRunning}
                className="w-full py-3 rounded font-bold flex items-center justify-center gap-2"
                style={{
                  backgroundColor: currentTheme.accent,
                  color: currentTheme.bg,
                  opacity: simulationRunning ? 0.5 : 1
                }}
              >
                <Play size={18} />
                BEGIN SIMULATION
              </button>
              <button
                onClick={resetSimulation}
                className="w-full py-2 rounded flex items-center justify-center gap-2"
                style={{ border: `1px solid ${currentTheme.primary}` }}
              >
                <RotateCcw size={18} />
                RESET
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-sm opacity-70">SPEED: {simulationSpeed}x</label>
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.5"
                value={simulationSpeed}
                onChange={(e) => setSimulationSpeed(parseFloat(e.target.value))}
                className="w-full"
                style={{ accentColor: currentTheme.primary }}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm opacity-70">NETWORK NODES</label>
              <button
                onClick={addDevice}
                className="w-full py-2 rounded flex items-center justify-center gap-2"
                style={{ border: `1px solid ${currentTheme.primary}` }}
              >
                <Plus size={18} />
                ADD NODE
              </button>
              <button
                onClick={() => setShowDatabase(true)}
                className="w-full py-2 rounded flex items-center justify-center gap-2"
                style={{ border: `1px solid ${currentTheme.primary}` }}
              >
                <Database size={18} />
                DATABASE
              </button>
            </div>

            {selectedDevice && (
              <div className="space-y-2 p-3 rounded" style={{ border: `1px solid ${currentTheme.primary}` }}>
                <div className="flex items-center justify-between">
                  <label className="text-sm opacity-70">SELECTED NODE</label>
                  <button
                    onClick={() => removeDevice(selectedDevice)}
                    className="text-xs px-2 py-1 rounded"
                    style={{ border: `1px solid ${currentTheme.error}`, color: currentTheme.error }}
                  >
                    REMOVE
                  </button>
                </div>
                {(() => {
                  const device = devices.find(d => d.id === selectedDevice);
                  if (!device) return null;
                  return (
                    <>
                      <input
                        type="text"
                        value={device.name}
                        onChange={(e) => updateDevice(selectedDevice, { name: e.target.value })}
                        className="w-full px-2 py-1 rounded text-sm"
                        style={{ 
                          backgroundColor: currentTheme.bg,
                          border: `1px solid ${currentTheme.primary}`,
                          color: currentTheme.primary
                        }}
                        placeholder="Name"
                      />
                      <input
                        type="text"
                        value={device.ip}
                        onChange={(e) => updateDevice(selectedDevice, { ip: e.target.value })}
                        className="w-full px-2 py-1 rounded text-sm"
                        style={{ 
                          backgroundColor: currentTheme.bg,
                          border: `1px solid ${currentTheme.primary}`,
                          color: currentTheme.primary
                        }}
                        placeholder="IP Address"
                      />
                      <input
                        type="text"
                        value={device.mac}
                        onChange={(e) => updateDevice(selectedDevice, { mac: e.target.value })}
                        className="w-full px-2 py-1 rounded text-sm"
                        style={{ 
                          backgroundColor: currentTheme.bg,
                          border: `1px solid ${currentTheme.primary}`,
                          color: currentTheme.primary
                        }}
                        placeholder="MAC Address"
                      />
                      <button
                        onClick={() => randomizeDevice(selectedDevice)}
                        className="w-full py-1 rounded text-sm"
                        style={{ border: `1px solid ${currentTheme.accent}`, color: currentTheme.accent }}
                      >
                        RANDOMIZE
                      </button>
                      
                      {mode === 'arp' && (
                        <button
                          onClick={() => {
                            const target = devices.find(d => d.id !== selectedDevice);
                            if (target) sendARPRequest(selectedDevice, target.ip);
                          }}
                          className="w-full py-2 rounded text-sm font-bold"
                          style={{ backgroundColor: currentTheme.accent, color: currentTheme.bg }}
                        >
                          SEND ARP REQUEST
                        </button>
                      )}
                      
                      {mode === 'rarp' && (
                        <button
                          onClick={() => sendRARPRequest(selectedDevice)}
                          className="w-full py-2 rounded text-sm font-bold"
                          style={{ backgroundColor: currentTheme.accent, color: currentTheme.bg }}
                        >
                          SEND RARP REQUEST
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            <div className="space-y-1 text-xs opacity-70">
              <div>PACKETS: {packetCount}</div>
              <div>DEVICES: {devices.length}</div>
              <div>CACHE ENTRIES: {arpCache.length}</div>
            </div>
          </div>
        </motion.aside>
          )}
        </AnimatePresence>

        <main className="flex-1 flex flex-col overflow-hidden relative z-10">
          <div className="flex-1 relative overflow-hidden" style={{ backgroundColor: currentTheme.bg }}>
            <svg className="absolute inset-0 w-full h-full opacity-20">
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke={currentTheme.primary} strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>

            <motion.div
              className="absolute z-10"
              style={{
                left: `${hubPosition.x}%`,
                top: `${hubPosition.y}%`,
                transform: 'translate(-50%, -50%)'
              }}
            >
              <div className="relative">
                <motion.div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: currentTheme.panel,
                    border: `2px solid ${currentTheme.primary}`,
                    boxShadow: `0 0 20px ${currentTheme.primary}`
                  }}
                  animate={{
                    boxShadow: [
                      `0 0 20px ${currentTheme.primary}`,
                      `0 0 30px ${currentTheme.primary}`,
                      `0 0 20px ${currentTheme.primary}`
                    ]
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Network size={32} />
                </motion.div>
                <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs whitespace-nowrap">
                  HUB
                </div>
              </div>
            </motion.div>

            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {devices.map(device => {
                const pos = getDevicePosition(device);
                const hasActivePacket = packets.some(p => 
                  (p.from === device.id || p.to === device.id) && p.progress < 100
                );
                
                return (
                  <motion.line
                    key={`line-${device.id}`}
                    x1={`${pos.x}%`}
                    y1={`${pos.y}%`}
                    x2={`${hubPosition.x}%`}
                    y2={`${hubPosition.y}%`}
                    stroke={hasActivePacket ? currentTheme.accent : currentTheme.primary}
                    strokeWidth={hasActivePacket ? "3" : "1"}
                    opacity={hasActivePacket ? "1" : "0.3"}
                    animate={hasActivePacket ? {
                      opacity: [0.5, 1, 0.5]
                    } : {}}
                    transition={{ duration: 0.5, repeat: Infinity }}
                  />
                );
              })}
            </svg>

            {devices.map(device => {
              const pos = getDevicePosition(device);
              const isSelected = selectedDevice === device.id;
              
              return (
                <motion.div
                  key={device.id}
                  className="absolute z-20 cursor-pointer"
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    transform: 'translate(-50%, -50%)'
                  }}
                  onClick={() => setSelectedDevice(device.id)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <div className="relative">
                    <motion.div
                      className="w-12 h-12 rounded-lg flex items-center justify-center"
                      style={{
                        backgroundColor: currentTheme.panel,
                        border: `2px solid ${isSelected ? currentTheme.accent : currentTheme.primary}`,
                        boxShadow: isSelected ? `0 0 20px ${currentTheme.accent}` : `0 0 10px ${currentTheme.primary}`
                      }}
                    >
                      <Cpu size={24} />
                    </motion.div>
                    <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2 text-xs whitespace-nowrap text-center">
                      <div className="font-bold">{device.name}</div>
                      <div className="opacity-70">{device.ip}</div>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {packets.map(packet => {
              const fromDevice = packet.from === 'hub' ? hubPosition : getDevicePosition(devices.find(d => d.id === packet.from)!);
              const toDevice = packet.to === 'hub' ? hubPosition : getDevicePosition(devices.find(d => d.id === packet.to)!);
              
              if (!fromDevice || !toDevice) return null;
              
              const progress = packet.progress / 100;
              const x = fromDevice.x + (toDevice.x - fromDevice.x) * progress;
              const y = fromDevice.y + (toDevice.y - fromDevice.y) * progress;
              
              return (
                <motion.div
                  key={packet.id}
                  className="absolute z-30 pointer-events-none"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    transform: 'translate(-50%, -50%)'
                  }}
                >
                  <motion.div
                    className="w-4 h-4 rounded-full"
                    style={{
                      backgroundColor: packet.type.includes('request') ? currentTheme.warning : currentTheme.accent,
                      boxShadow: `0 0 15px ${packet.type.includes('request') ? currentTheme.warning : currentTheme.accent}`
                    }}
                    animate={{
                      scale: [1, 1.2, 1]
                    }}
                    transition={{ duration: 0.5, repeat: Infinity }}
                  />
                </motion.div>
              );
            })}
          </div>

          <AnimatePresence>
            {showControlPanel && (
              <motion.div
                initial={{ y: 192, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 192, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="h-48 border-t grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-px absolute md:relative bottom-0 left-0 right-0 z-20" 
                style={{ 
                  borderColor: currentTheme.primary + '40',
                  backgroundColor: currentTheme.primary + '40'
                }}
              >
            <div className="overflow-y-auto p-4" style={{ backgroundColor: currentTheme.panel }}>
              <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
                <Activity size={16} />
                ACTIVITY LOG
              </h3>
              <div className="space-y-1 text-xs">
                {activityLog.map(log => (
                  <div 
                    key={log.id}
                    className="flex gap-2"
                    style={{ 
                      color: log.type === 'error' ? currentTheme.error :
                             log.type === 'warning' ? currentTheme.warning :
                             log.type === 'success' ? currentTheme.accent :
                             currentTheme.primary
                    }}
                  >
                    <span className="opacity-50">[{log.timestamp}]</span>
                    <span>{log.message}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-y-auto p-4" style={{ backgroundColor: currentTheme.panel }}>
              <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
                <Database size={16} />
                ARP CACHE TABLE
              </h3>
              <div className="space-y-1 text-xs">
                {arpCache.length === 0 ? (
                  <div className="opacity-50">No cache entries</div>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="opacity-70">
                        <th className="text-left">IP Address</th>
                        <th className="text-left">MAC Address</th>
                        <th className="text-left">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {arpCache.map((entry, idx) => (
                        <tr key={idx}>
                          <td>{entry.ip}</td>
                          <td>{entry.mac}</td>
                          <td className="opacity-50">{entry.timestamp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <AnimatePresence>
        {showGuidance && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
            onClick={() => setShowGuidance(false)}
          >
            <motion.div
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 50 }}
              className="max-w-md w-full p-6 rounded-lg"
              style={{
                backgroundColor: currentTheme.panel,
                border: `2px solid ${currentTheme.primary}`,
                boxShadow: `0 0 30px ${currentTheme.primary}`
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-bold mb-4" style={{ color: currentTheme.accent }}>
                SYSTEM MESSAGE
              </h3>
              <p className="mb-6 text-sm leading-relaxed">
                {guidanceMessage}
              </p>
              <button
                onClick={handleGuidanceContinue}
                className="w-full py-3 rounded font-bold"
                style={{
                  backgroundColor: currentTheme.accent,
                  color: currentTheme.bg
                }}
              >
                CONTINUE
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDatabase && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
            onClick={() => setShowDatabase(false)}
          >
            <motion.div
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 50 }}
              className="max-w-4xl w-full max-h-[80vh] overflow-y-auto p-6 rounded-lg"
              style={{
                backgroundColor: currentTheme.panel,
                border: `2px solid ${currentTheme.primary}`,
                boxShadow: `0 0 30px ${currentTheme.primary}`
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold flex items-center gap-2" style={{ color: currentTheme.accent }}>
                  <Database size={24} />
                  NEBULA DATABASE
                </h3>
                <button
                  onClick={() => setShowDatabase(false)}
                  className="px-4 py-2 rounded"
                  style={{ border: `1px solid ${currentTheme.primary}` }}
                >
                  CLOSE
                </button>
              </div>
              
              <div className="space-y-2">
                {devices.map(device => (
                  <div 
                    key={device.id}
                    className="p-4 rounded grid grid-cols-1 md:grid-cols-4 gap-2 items-center"
                    style={{ 
                      border: `1px solid ${currentTheme.primary}40`,
                      backgroundColor: currentTheme.bg
                    }}
                  >
                    <div>
                      <div className="text-xs opacity-50">NAME</div>
                      <div className="font-bold">{device.name}</div>
                    </div>
                    <div>
                      <div className="text-xs opacity-50">IP ADDRESS</div>
                      <div>{device.ip}</div>
                    </div>
                    <div>
                      <div className="text-xs opacity-50">MAC ADDRESS</div>
                      <div>{device.mac}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedDevice(device.id);
                          setShowDatabase(false);
                        }}
                        className="flex-1 px-3 py-1 rounded text-xs"
                        style={{ border: `1px solid ${currentTheme.accent}`, color: currentTheme.accent }}
                      >
                        SELECT
                      </button>
                      <button
                        onClick={() => removeDevice(device.id)}
                        className="px-3 py-1 rounded text-xs"
                        style={{ border: `1px solid ${currentTheme.error}`, color: currentTheme.error }}
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              <button
                onClick={() => {
                  addDevice();
                }}
                className="w-full mt-4 py-3 rounded font-bold flex items-center justify-center gap-2"
                style={{
                  backgroundColor: currentTheme.accent,
                  color: currentTheme.bg
                }}
              >
                <Plus size={18} />
                ADD NEW DEVICE
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;