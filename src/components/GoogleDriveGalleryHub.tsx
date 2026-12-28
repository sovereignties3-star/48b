import React, { useState, useEffect } from 'react';
import { Folder, Image as ImageIcon, Video, Download, Search, RefreshCw, Lock, ExternalLink, Play, Eye } from 'lucide-react';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  googleProvider,
  getGoogleWorkspaceToken,
  setGoogleWorkspaceToken,
  clearGoogleWorkspaceToken,
} from '../firebase';

export const GoogleDriveGalleryHub: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getGoogleWorkspaceToken());
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [files, setFiles] = useState<any[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewFile, setPreviewFile] = useState<any | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      const savedToken = getGoogleWorkspaceToken();
      if (currentUser && savedToken) {
        setToken(savedToken);
      } else {
        setToken(null);
      }
      setIsCheckingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setErrorNotice(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setGoogleWorkspaceToken(credential.accessToken);
        setToken(credential.accessToken);
        setUser(result.user);
        fetchDriveFiles(credential.accessToken);
      }
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      setErrorNotice('Google sign-in was blocked or cancelled. Please allow popups and try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const fetchDriveFiles = async (accessToken: string) => {
    setLoading(true);
    setErrorNotice(null);
    try {
      // Query for images and videos in Google Drive
      const q = encodeURIComponent("mimeType contains 'image/' or mimeType contains 'video/'");
      const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=50&fields=files(id,name,mimeType,size,thumbnailLink,webViewLink,createdTime)`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        if (res.status === 401) {
          setToken(null);
          clearGoogleWorkspaceToken();
          setErrorNotice('Session expired. Please sign in with Google again.');
          return;
        }
        throw new Error(`Failed to fetch Drive files: ${res.statusText}`);
      }
      const data = await res.json();
      setFiles(data.files || []);
    } catch (err: any) {
      console.error(err);
      setErrorNotice(err.message || 'Error fetching files from Google Drive.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDriveFiles(token);
    }
  }, [token]);

  const filteredFiles = files.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase());
    const isImg = f.mimeType?.startsWith('image/');
    const isVid = f.mimeType?.startsWith('video/');
    if (filterType === 'image') return matchesSearch && isImg;
    if (filterType === 'video') return matchesSearch && isVid;
    return matchesSearch;
  });

  if (isCheckingAuth) {
    return (
      <div className="flex items-center justify-center p-24 text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin mr-2" /> Initializing Google Drive Secure Gateway...
      </div>
    );
  }

  if (!user || !token) {
    return (
      <div className="max-w-3xl mx-auto my-12 p-8 bg-slate-900/80 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur text-center">
        <div className="w-16 h-16 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Folder className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-3">Google Drive Media Vault</h2>
        <p className="text-slate-400 mb-8 max-w-lg mx-auto">
          Connect your Google Drive securely to browse, stream, filter, and download all your personal photos and videos in high fidelity.
        </p>
        {errorNotice && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm rounded-xl">
            {errorNotice}
          </div>
        )}
        <button
          onClick={handleSignIn}
          disabled={isLoggingIn}
          className="inline-flex items-center gap-3 px-6 py-3 bg-white hover:bg-slate-100 text-slate-900 font-semibold rounded-xl shadow-lg transition transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
        >
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          {isLoggingIn ? 'Connecting to Google Drive...' : 'Sign in with Google Drive'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-900/60 border border-slate-800 p-6 rounded-2xl backdrop-blur">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Folder className="w-5 h-5 text-indigo-400" /> Google Drive Media Gallery
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Connected as <span className="text-indigo-300 font-medium">{user.email}</span> ({files.length} items found)
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            onClick={() => token && fetchDriveFiles(token)}
            disabled={loading}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition"
            title="Refresh files"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-4">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition ${filterType === 'all' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
        >
          All Assets ({files.length})
        </button>
        <button
          onClick={() => setFilterType('image')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-1.5 ${filterType === 'image' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
        >
          <ImageIcon className="w-4 h-4" /> Photos ({files.filter(f => f.mimeType?.startsWith('image/')).length})
        </button>
        <button
          onClick={() => setFilterType('video')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-1.5 ${filterType === 'video' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
        >
          <Video className="w-4 h-4" /> Videos ({files.filter(f => f.mimeType?.startsWith('video/')).length})
        </button>
      </div>

      {errorNotice && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm rounded-xl">
          {errorNotice}
        </div>
      )}

      {/* Gallery Grid */}
      {loading && files.length === 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-square bg-slate-900/50 rounded-2xl animate-pulse border border-slate-800" />
          ))}
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/40 border border-slate-800 rounded-2xl">
          <Folder className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-300">No media files found</h3>
          <p className="text-slate-500 text-sm mt-1">Make sure your Google Drive has photos or videos stored in it.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredFiles.map((file) => {
            const isVideo = file.mimeType?.startsWith('video/');
            return (
              <div
                key={file.id}
                className="group relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg hover:border-indigo-500/50 transition flex flex-col"
              >
                <div className="aspect-square bg-slate-950 relative overflow-hidden flex items-center justify-center">
                  {file.thumbnailLink ? (
                    <img
                      src={file.thumbnailLink.replace('=s220', '=s600')}
                      alt={file.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : isVideo ? (
                    <Video className="w-12 h-12 text-slate-600" />
                  ) : (
                    <ImageIcon className="w-12 h-12 text-slate-600" />
                  )}

                  {isVideo && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-indigo-600/90 text-white flex items-center justify-center shadow-lg">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent opacity-0 group-hover:opacity-100 transition flex items-end p-4">
                    <div className="flex items-center gap-2 w-full">
                      <button
                        onClick={() => setPreviewFile(file)}
                        className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1 shadow"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                      <a
                        href={`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl"
                        title="Download file"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-900 flex-1 flex flex-col justify-between">
                  <p className="text-xs font-medium text-slate-200 truncate" title={file.name}>
                    {file.name}
                  </p>
                  <div className="flex items-center justify-between mt-2 text-[10px] text-slate-500">
                    <span>{isVideo ? 'Video' : 'Photo'}</span>
                    {file.size && <span>{(Number(file.size) / (1024 * 1024)).toFixed(1)} MB</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-white font-semibold truncate max-w-xl">{previewFile.name}</h3>
              <button
                onClick={() => setPreviewFile(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition"
              >
                Close
              </button>
            </div>
            <div className="p-6 flex-1 flex items-center justify-center bg-slate-950 overflow-auto">
              {previewFile.mimeType?.startsWith('video/') ? (
                <video
                  src={`https://www.googleapis.com/drive/v3/files/${previewFile.id}?alt=media`}
                  controls
                  autoPlay
                  className="max-h-[70vh] rounded-xl shadow-lg"
                />
              ) : (
                <img
                  src={`https://www.googleapis.com/drive/v3/files/${previewFile.id}?alt=media`}
                  alt={previewFile.name}
                  className="max-h-[70vh] object-contain rounded-xl shadow-lg"
                />
              )}
            </div>
            <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-900">
              <span className="text-xs text-slate-400">MimeType: {previewFile.mimeType}</span>
              <a
                href={`https://www.googleapis.com/drive/v3/files/${previewFile.id}?alt=media`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow"
              >
                <Download className="w-4 h-4" /> Download Original
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
