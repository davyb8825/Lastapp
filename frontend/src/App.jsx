import React, { useState, useEffect } from 'react'
import { Settings, Zap, Download, Play, Square } from 'lucide-react'

function App() {
  const [apps, setApps] = useState([])
  const [buildQueue, setBuildQueue] = useState([])
  const [description, setDescription] = useState('')
  const [building, setBuilding] = useState(false)

  useEffect(() => {
    fetchApps()
    setupWebSocket()
  }, [])

  const fetchApps = async () => {
    try {
      const response = await fetch('/api/apps')
      const data = await response.json()
      setApps(data)
    } catch (error) {
      console.error('Failed to fetch apps:', error)
    }
  }

  const setupWebSocket = () => {
    const ws = new WebSocket('ws://localhost:3000')
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'build_update') {
        fetchApps() // Refresh apps when build completes
        setBuilding(false)
      }
    }
  }

  const generateApp = async () => {
    if (!description.trim()) return
    
    setBuilding(true)
    try {
      const response = await fetch('/api/generate-app', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description })
      })
      
      const result = await response.json()
      if (result.success) {
        setBuildQueue([...buildQueue, result.app])
        setDescription('')
      }
    } catch (error) {
      console.error('Failed to generate app:', error)
      setBuilding(false)
    }
  }

  return (
    <div className="min-h-screen bg-printer-dark text-white">
      {/* Header */}
      <header className="bg-printer-gray p-4 border-b border-printer-orange">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold text-printer-orange">LastApp</h1>
          <div className="text-sm opacity-75">The App Store Killer</div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* 3D Printer Control Panel */}
          <div className="bg-printer-gray rounded-lg p-6 border border-printer-orange/30">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <Zap className="mr-2 text-printer-orange" />
              App Printer
            </h2>
            
            <div className="space-y-4">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your app... (e.g., 'A simple calculator with dark theme')"
                className="w-full p-3 bg-printer-dark border border-gray-600 rounded text-white placeholder-gray-400 h-24 resize-none"
                disabled={building}
              />
              
              <button
                onClick={generateApp}
                disabled={building || !description.trim()}
                className="w-full bg-printer-orange hover:bg-orange-600 disabled:bg-gray-600 text-white py-3 px-4 rounded font-semibold flex items-center justify-center"
              >
                {building ? (
                  <>
                    <Square className="mr-2 animate-spin" />
                    Printing App...
                  </>
                ) : (
                  <>
                    <Play className="mr-2" />
                    Print App
                  </>
                )}
              </button>
            </div>

            {/* Build Progress */}
            {building && (
              <div className="mt-4 p-4 bg-printer-dark rounded border border-printer-orange/50">
                <div className="text-sm text-printer-orange mb-2">Build Progress</div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div className="bg-printer-orange h-2 rounded-full animate-pulse" style={{width: '60%'}}></div>
                </div>
                <div className="text-xs mt-2 opacity-75">Generating app structure...</div>
              </div>
            )}
          </div>

          {/* App Library */}
          <div className="bg-printer-gray rounded-lg p-6 border border-printer-orange/30">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <Download className="mr-2 text-printer-orange" />
              Your Apps ({apps.length})
            </h2>
            
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {apps.length === 0 ? (
                <div className="text-center py-8 opacity-75">
                  <div className="text-4xl mb-2">🏭</div>
                  <div>No apps printed yet</div>
                  <div className="text-sm">Create your first app to get started</div>
                </div>
              ) : (
                apps.map((app) => (
                  <div key={app.id} className="bg-printer-dark p-4 rounded border border-gray-600 hover:border-printer-orange/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="text-2xl mr-3">{app.icon}</span>
                        <div>
                          <div className="font-semibold">{app.name}</div>
                          <div className="text-sm opacity-75 truncate">{app.description}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs rounded ${
                          app.status === 'completed' 
                            ? 'bg-green-600 text-white' 
                            : 'bg-yellow-600 text-white'
                        }`}>
                          {app.status}
                        </span>
                        {app.status === 'completed' && (
                          <button className="bg-printer-orange hover:bg-orange-600 px-3 py-1 text-xs rounded">
                            Run
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
