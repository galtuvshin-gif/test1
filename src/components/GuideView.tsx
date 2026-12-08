import React from 'react';
import { FileDown, Keyboard, MonitorPlay, SlidersHorizontal } from 'lucide-react';
import { SLIDES_META } from '../data/defaultReportData';

interface GuideViewProps {
  onGoPreview: () => void;
  onGoEdit: () => void;
  onExportPptx: () => void;
}

export const GuideView: React.FC<GuideViewProps> = ({
  onGoPreview,
  onGoEdit,
  onExportPptx,
}) => {
  return (
    <div className="w-full min-w-0 max-w-[1000px] mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-4 sm:space-y-8">
      <div className="pb-4 sm:pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-base sm:text-xl font-bold text-[#0B2240] dark:text-slate-100 leading-snug">
          Танилцуулга бэлтгэх болон PowerPoint (.pptx) ашиглах заавар
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
          “Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн албан ёсны өнгө төрх (www.dmp.mn)-т суурилсан загварыг хэрхэн ашиглах вэ?
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="p-4 sm:p-6 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 rounded-lg space-y-3">
          <div className="flex items-center gap-2.5 text-[#0B2240] dark:text-slate-100">
            <SlidersHorizontal className="w-5 h-5 text-[#C2410C] dark:text-orange-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold">1. Тоон мэдээллээ оруулж шинэчлэх</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Одоо орсон байгаа тоонууд нь Гангийн үйлдвэрийн цех, нэгжүүд (БҮЦ, ЦҮЦ, Төмөр бэлтэх цех ТБЦ, ҮШСЦ, ЦА, АТА, ЗҮА, Лаборатори, ЧХХ, Удирдлага)-д тохируулан бэлтгэсэн жишиг өгөгдөл юм. Та <span className="font-semibold text-[#0B2240] dark:text-slate-100">“Тоо баримт бүртгэл”</span>, <span className="font-semibold text-[#0B2240] dark:text-slate-100">“Зөрүү &amp; Дүгнэлт”</span> болон <span className="font-semibold text-[#0B2240] dark:text-slate-100">“Актлах жагсаалт”</span> хэсэгт бодит тоо, фото зургаа оруулахад бүх слайд шууд шинэчлэгдэнэ.
          </p>
          <button
            type="button"
            onClick={onGoEdit}
            className="min-h-[38px] inline-flex items-center text-xs font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
          >
            Тоо баримт бүртгэл рүү орох →
          </button>
        </div>

        <div className="p-4 sm:p-6 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 rounded-lg space-y-3">
          <div className="flex items-center gap-2.5 text-[#0B2240] dark:text-slate-100">
            <FileDown className="w-5 h-5 text-[#C2410C] dark:text-orange-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold">2. Microsoft PowerPoint (.pptx) татаж авах</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <span className="font-semibold text-[#0B2240] dark:text-slate-100">“PPTX”</span> татах товчийг дарснаар {SLIDES_META.length} слайдтай, 16:9 хэмжээтэй, дотроо график (Native Bar &amp; Doughnut Chart), хүснэгт, актлах хөрөнгийн зураг, шилжилт ба автомат оролтын анимац, илтгэгчийн тэмдэглэлтэй Microsoft PowerPoint файл шууд татагдана.
          </p>
          <button
            type="button"
            onClick={onExportPptx}
            className="min-h-[38px] inline-flex items-center text-xs font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
          >
            PPTX файл татах →
          </button>
        </div>

        <div className="p-4 sm:p-6 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 rounded-lg space-y-3">
          <div className="flex items-center gap-2.5 text-[#0B2240] dark:text-slate-100">
            <MonitorPlay className="w-5 h-5 text-[#C2410C] dark:text-orange-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold">3. PowerPoint дээр анимац ажиллах ба нэмж засах</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Татаж авсан <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">.pptx</code> файлд слайд хоорондын <span className="font-semibold">Fade / Push</span> шилжилт болон карт, хүснэгт, графикийн <span className="font-semibold">автомат дараалсан анимац</span> суусан тул F5 (Slide Show) дарахад шууд ажиллана. Хэрэв өөрчлөх бол PowerPoint-ийн <span className="font-semibold">Animations → Animation Pane</span> эсвэл <span className="font-semibold">Transitions</span> цэснээс хүссэнээрээ тохируулах боломжтой.
          </p>
        </div>

        <div className="p-4 sm:p-6 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 rounded-lg space-y-3">
          <div className="flex items-center gap-2.5 text-[#0B2240] dark:text-slate-100">
            <Keyboard className="w-5 h-5 text-[#C2410C] dark:text-orange-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold">4. Эндээс шууд дэлгэцээр танилцуулах</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Хэрэв та хурлын заалны дэлгэц эсвэл проекторт шууд залгаад эндээс танилцуулах бол <span className="font-semibold text-[#0B2240] dark:text-slate-100">“PPT Танилцуулга”</span> хэсгийн <span className="font-semibold">“Дэлгэцээр тоглуулах”</span> товчийг дараарай. Гарын товчлуур:
          </p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono text-slate-700 dark:text-slate-300 pt-1">
            <span>← / → : Слайд солих</span>
            <span>·</span>
            <span>Space : Дараагийн слайд</span>
            <span>·</span>
            <span>Esc : Гарах</span>
          </div>
          <button
            type="button"
            onClick={onGoPreview}
            className="min-h-[38px] inline-flex items-center text-xs font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
          >
            Танилцуулга руу буцах →
          </button>
        </div>
      </div>
    </div>
  );
};
