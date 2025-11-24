import React, { useState } from 'react';
import { UserProfile } from '../types';
import { validateProfile, saveUserProfile } from '../services/storageService';
import Button from './Button';

interface UserProfileProps {
  onComplete: () => void;
  existingProfile: UserProfile | null;
}

const UserProfileComponent: React.FC<UserProfileProps> = ({ onComplete, existingProfile }) => {
  const [profile, setProfile] = useState<UserProfile>(existingProfile || {
    username: '',
    firstName: '',
    lastName: '',
    email: '',
    dateOfBirth: '',
    bio: ''
  });

  const [errors, setErrors] = useState<Partial<UserProfile>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
    // Clear error for this field
    if (errors[name as keyof UserProfile]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateProfile(profile);
    
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    saveUserProfile(profile);
    onComplete();
  };

  const inputClasses = "w-full px-4 py-3 rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all";
  const labelClasses = "block text-sm font-semibold text-slate-700 mb-1";
  const errorClasses = "text-red-500 text-xs mt-1";

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100 mt-10">
      <div className="bg-indigo-900 p-8 text-white text-center">
        <h2 className="text-3xl font-bold mb-2">Welcome Educator</h2>
        <p className="opacity-80">Let's build your profile to personalize your teaching journey.</p>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className={labelClasses}>First Name</label>
            <input 
              type="text" 
              name="firstName" 
              value={profile.firstName} 
              onChange={handleChange}
              className={`${inputClasses} ${errors.firstName ? 'border-red-300 bg-red-50' : ''}`}
            />
            {errors.firstName && <p className={errorClasses}>{errors.firstName}</p>}
          </div>
          
          <div>
            <label className={labelClasses}>Last Name</label>
            <input 
              type="text" 
              name="lastName" 
              value={profile.lastName} 
              onChange={handleChange}
              className={`${inputClasses} ${errors.lastName ? 'border-red-300 bg-red-50' : ''}`}
            />
             {errors.lastName && <p className={errorClasses}>{errors.lastName}</p>}
          </div>
        </div>

        <div>
          <label className={labelClasses}>Username</label>
          <input 
            type="text" 
            name="username" 
            placeholder="e.g. TeachMaster2025"
            value={profile.username} 
            onChange={handleChange}
            className={`${inputClasses} ${errors.username ? 'border-red-300 bg-red-50' : ''}`}
          />
           {errors.username && <p className={errorClasses}>{errors.username}</p>}
        </div>

        <div>
          <label className={labelClasses}>Email Address</label>
          <input 
            type="email" 
            name="email" 
            value={profile.email} 
            onChange={handleChange}
            className={`${inputClasses} ${errors.email ? 'border-red-300 bg-red-50' : ''}`}
          />
           {errors.email && <p className={errorClasses}>{errors.email}</p>}
        </div>

        <div>
          <label className={labelClasses}>Date of Birth</label>
          <input 
            type="date" 
            name="dateOfBirth" 
            value={profile.dateOfBirth} 
            onChange={handleChange}
            className={`${inputClasses} ${errors.dateOfBirth ? 'border-red-300 bg-red-50' : ''}`}
          />
           {errors.dateOfBirth && <p className={errorClasses}>{errors.dateOfBirth}</p>}
        </div>

        <div>
          <label className={labelClasses}>Teaching Philosophy / Bio (Optional)</label>
          <textarea 
            name="bio" 
            rows={3}
            value={profile.bio || ''} 
            onChange={handleChange}
            className={inputClasses}
            placeholder="What drives your passion for education?"
          />
        </div>

        <div className="pt-4">
          <Button type="submit" className="w-full text-lg py-4 shadow-lg hover:shadow-xl">
            {existingProfile ? 'Update Profile' : 'Start My Journey'}
          </Button>
        </div>

      </form>
    </div>
  );
};

export default UserProfileComponent;
