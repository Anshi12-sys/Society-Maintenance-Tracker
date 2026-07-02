import React, { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  FileText,
  UploadCloud,
  ChevronLeft,
  Sparkles,
  AlertTriangle,
  X,
  FileImage,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const complaintFormSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters long'),
  description: z.string().min(15, 'Description must be at least 15 characters long'),
  categoryId: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
});

type ComplaintFormValues = z.infer<typeof complaintFormSchema>;

const ComplaintForm: React.FC = () => {
  const navigate = useNavigate();

  const [categories, setCategories] = useState<any[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // AI Assist State
  const [isAIAnalyzing, setIsAIAnalyzing] = useState(false);
  const [aiPredictions, setAIPredictions] = useState<any>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ComplaintFormValues>({
    resolver: zodResolver(complaintFormSchema),
  });

  const watchTitle = watch('title');
  const watchDescription = watch('description');

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await api.get('/complaints/categories');
        if (res.data.success) {
          setCategories(res.data.data);
        }
      } catch (err) {
        toast.error('Failed to load categories');
      }
    };
    fetchCats();
  }, []);

  // AI Assist Trigger
  const handleAIAssist = async () => {
    if (!watchTitle || watchTitle.length < 5 || !watchDescription || watchDescription.length < 10) {
      toast.error('Please enter a longer title and description to run AI analysis');
      return;
    }

    setIsAIAnalyzing(true);
    try {
      const res = await api.post('/complaints/ai-analyze', {
        title: watchTitle,
        description: watchDescription,
      });

      if (res.data.success) {
        const predictions = res.data.data;
        setAIPredictions(predictions);

        // Auto apply suggestions
        if (predictions.category?.categoryId) {
          setValue('categoryId', predictions.category.categoryId);
        }
        if (predictions.priority?.priority) {
          setValue('priority', predictions.priority.priority);
        }
        toast.success('AI suggestions applied successfully!');
      }
    } catch (err) {
      toast.error('AI analysis failed');
    } finally {
      setIsAIAnalyzing(false);
    }
  };

  // Drag and drop files handling
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      addFiles(filesArray);
    }
  };

  const addFiles = (files: File[]) => {
    // Limit to 5 files max
    const newFiles = [...selectedFiles, ...files].slice(0, 5);
    setSelectedFiles(newFiles);

    // Generate previews
    const previews = newFiles.map((file) => URL.createObjectURL(file));
    setFilePreviews(previews);
  };

  const removeFile = (index: number) => {
    const updatedFiles = [...selectedFiles];
    updatedFiles.splice(index, 1);
    setSelectedFiles(updatedFiles);

    const updatedPreviews = [...filePreviews];
    URL.revokeObjectURL(updatedPreviews[index]);
    updatedPreviews.splice(index, 1);
    setFilePreviews(updatedPreviews);
  };

  const onSubmit = async (data: ComplaintFormValues) => {
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('description', data.description);
      
      if (data.categoryId) {
        formData.append('categoryId', data.categoryId);
      }
      formData.append('priority', data.priority);

      selectedFiles.forEach((file) => {
        formData.append('images', file);
      });

      const res = await api.post('/complaints', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success) {
        toast.success('Complaint submitted successfully!');
        navigate('/resident/complaints');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to submit complaint');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/resident/dashboard')}
          className="p-2 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Raise Complaint</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            File a maintenance request with pictures and run AI predictions.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Form Container */}
        <form onSubmit={handleSubmit(onSubmit)} className="lg:col-span-2 space-y-6">
          <div className="p-6 glass-card rounded-2xl space-y-5">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Complaint Title</label>
              <input
                {...register('title')}
                type="text"
                placeholder="e.g. Clogged bathroom pipe leaking"
                className={`w-full px-4 py-2.5 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all ${
                  errors.title ? 'border-red-500' : 'border-slate-200'
                }`}
              />
              {errors.title && (
                <p className="text-xs text-red-500 font-semibold">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Detailed Description</label>
              <textarea
                {...register('description')}
                rows={5}
                placeholder="Please describe the issue in detail. Specify locations, signs of trouble, and any prior fixes."
                className={`w-full px-4 py-2.5 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all ${
                  errors.description ? 'border-red-500' : 'border-slate-200'
                }`}
              />
              {errors.description && (
                <p className="text-xs text-red-500 font-semibold">{errors.description.message}</p>
              )}
            </div>

            {/* Split selectors */}
            <div className="grid sm:grid-cols-2 gap-4">
              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Category</label>
                <select
                  {...register('categoryId')}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                >
                  <option value="">Select Category (or let AI suggest)</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name} ({cat.slaHours}h SLA)
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Priority</label>
                <select
                  {...register('priority')}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                >
                  <option value="low">Low (Minor annoyance)</option>
                  <option value="medium">Medium (Standard repairs)</option>
                  <option value="high">High (Major impairment)</option>
                  <option value="urgent">Urgent (Safety concern / hazard)</option>
                </select>
              </div>
            </div>

            {/* Drag & Drop File Upload Area */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Attach Images (Max 5)</label>
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-primary dark:hover:border-primary rounded-2xl p-6 transition-all text-center relative cursor-pointer bg-white/30 dark:bg-slate-900/10">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={onFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center gap-2">
                  <UploadCloud className="h-10 w-10 text-slate-400" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Drag & Drop files or click to upload</span>
                  <span className="text-[10px] text-slate-400">PNG, JPG, JPEG, WEBP up to 5MB</span>
                </div>
              </div>

              {/* Preview thumbnails */}
              {filePreviews.length > 0 && (
                <div className="grid grid-cols-5 gap-3 pt-3">
                  {filePreviews.map((preview, index) => (
                    <div key={index} className="relative aspect-square rounded-xl overflow-hidden group border border-slate-200 dark:border-slate-800">
                      <img src={preview} alt="upload preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-90 hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleAIAssist}
              disabled={isAIAnalyzing}
              className="inline-flex items-center gap-2 px-5 py-3 border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary font-semibold rounded-xl text-xs transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              {isAIAnalyzing ? 'AI Analyzing...' : 'Run AI Assistant'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs shadow-lg shadow-primary/20 transition-all disabled:opacity-50"
            >
              {isSubmitting ? 'Filing Complaint...' : 'File Complaint'}
            </button>
          </div>
        </form>

        {/* AI Info sidebar */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {aiPredictions ? (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="p-6 glass-card rounded-2xl space-y-4 border-primary/20 bg-primary/5"
              >
                <div className="flex items-center gap-2 border-b pb-3">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">AI Copilot Analysis</h3>
                </div>

                <div className="space-y-3.5 text-xs text-slate-650 dark:text-slate-400">
                  <div>
                    <span className="font-bold text-[10px] text-slate-500 uppercase">Suggested Category</span>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                      {aiPredictions.category?.categoryName || 'Unknown'} (Confidence: {Math.round(aiPredictions.category?.confidence * 100)}%)
                    </p>
                  </div>
                  <div>
                    <span className="font-bold text-[10px] text-slate-500 uppercase">Predicted Severity</span>
                    <p className="font-semibold text-slate-850 dark:text-slate-200 mt-0.5 capitalize">
                      {aiPredictions.priority?.priority || 'medium'} (Confidence: {Math.round(aiPredictions.priority?.confidence * 100)}%)
                    </p>
                  </div>
                  <div>
                    <span className="font-bold text-[10px] text-slate-500 uppercase">Automated Summary</span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300 mt-0.5 italic">
                      "{aiPredictions.summary}"
                    </p>
                  </div>

                  {/* Duplicate warning check */}
                  {aiPredictions.duplicateDetection?.isDuplicatePossible && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-xl flex gap-2">
                      <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                      <div>
                        <span className="font-bold text-amber-600 dark:text-amber-400">Potential Duplicates!</span>
                        <p className="text-[10px] text-amber-700 dark:text-amber-400 mt-1 leading-normal">
                          A similar complaint has been raised recently in Flat{' '}
                          <strong>{aiPredictions.duplicateDetection.matches[0]?.flatNumber}</strong>: "
                          {aiPredictions.duplicateDetection.matches[0]?.title}"
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-6 glass-card rounded-2xl text-center py-10 space-y-3"
              >
                <Sparkles className="h-8 w-8 text-slate-300 dark:text-slate-700 mx-auto" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-350 block">AI Smart Assister</span>
                <p className="text-[10px] text-slate-450 dark:text-slate-500 leading-normal">
                  Write down your complaint details, then click "Run AI Assistant" to auto-detect categories, duplicate issues in the building, and set SLA priority tags.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default ComplaintForm;
