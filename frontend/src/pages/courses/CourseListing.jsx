import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiCheck, FiChevronLeft, FiChevronRight, FiFilter, FiSearch, FiX } from 'react-icons/fi';
import CourseCard from '../../components/ui/CourseCard';
import { CourseCardSkeleton } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { courseService } from '../../services/courseService';
import { authService } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { CATEGORIES_FALLBACK, LEVELS, SORT_OPTIONS } from '../../constants';
import toast from 'react-hot-toast';

export default function CourseListing() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [categories, setCategories] = useState(CATEGORIES_FALLBACK);
  const [result, setResult] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  // const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 450);

  const categoryParam = searchParams.get('categories') || '';
  const legacyCategory = searchParams.get('category') || '';
  const level = searchParams.get('level') || '';
  const sort = searchParams.get('sort') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const selectedCategories = useMemo(() => {
    const raw = categoryParam || legacyCategory;
    return raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }, [categoryParam, legacyCategory]);

  const categorySummary = selectedCategories.length
    ? selectedCategories.length === 1
      ? selectedCategories[0]
      : `${selectedCategories[0]} +${selectedCategories.length - 1}`
    : 'All categories';

  useEffect(() => {
    courseService.getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      authService
        .getWishlist()
        .then((res) => setWishlistIds(res.data.map((c) => c._id)))
        .catch(() => {});
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (debouncedSearch) params.set('search', debouncedSearch);
    else params.delete('search');
    params.delete('page');
    setSearchParams(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      try {
        const res = await courseService.getCourses({
          categories: selectedCategories.length ? selectedCategories.join(',') : undefined,
          category: !selectedCategories.length && legacyCategory ? legacyCategory : undefined,
          level: level || undefined,
          sort: sort || undefined,
          search: searchParams.get('search') || undefined,
          page,
          limit: 12,
        });
        if (!ignore) setResult(res);
      } catch (err) {
        toast.error('Could not load courses right now.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryParam, legacyCategory, level, sort, page, searchParams.get('search')]);

  const updateParam = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete('page');
    setSearchParams(params);
  };

  const updateSelectedCategories = (nextCategories) => {
    const params = new URLSearchParams(searchParams);
    params.delete('category');
    if (nextCategories.length) {
      params.set('categories', nextCategories.join(','));
    } else {
      params.delete('categories');
    }
    params.delete('page');
    setSearchParams(params);
  };

  const toggleCategory = (categoryName) => {
    const nextCategories = selectedCategories.includes(categoryName)
      ? selectedCategories.filter((item) => item !== categoryName)
      : [...selectedCategories, categoryName];
    updateSelectedCategories(nextCategories);
  };

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams);
    params.delete('category');
    params.delete('categories');
    params.delete('level');
    params.delete('page');
    setSearchParams(params);
  };

  const goToPage = (p) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', p);
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleWishlist = async (courseId) => {
    if (!isAuthenticated) {
      toast.error('Log in to save courses to your wishlist.');
      return;
    }
    const isSaved = wishlistIds.includes(courseId);
    try {
      if (isSaved) {
        await authService.removeFromWishlist(courseId);
        setWishlistIds((ids) => ids.filter((id) => id !== courseId));
        toast.success('Removed from wishlist');
      } else {
        await authService.addToWishlist(courseId);
        setWishlistIds((ids) => [...ids, courseId]);
        toast.success('Added to wishlist');
      }
    } catch (err) {
      toast.error(err.message || 'Could not update wishlist');
    }
  };

  const activeFilterCount = selectedCategories.length + (level ? 1 : 0);

  const FiltersPanel = (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/70 bg-gradient-to-br from-ink-900 via-slate-900 to-cobalt-950 p-5 text-white shadow-lg shadow-cobalt-950/10">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/55">Filters</p>
            <h3 className="mt-1 text-lg font-semibold">Refine courses</h3>
          </div>
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/80">
            {activeFilterCount} active
          </span>
        </div>
      </div>

      <div className="space-y-3 rounded-3xl border border-ink-900/8 bg-white/90 p-4 shadow-sm backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink-900">Category</h3>
            <p className="text-xs text-ink-900/45">Multi-select supported</p>
          </div>
          {selectedCategories.length > 0 && (
            <button onClick={() => updateSelectedCategories([])} className="text-xs font-semibold text-cobalt-600 hover:text-cobalt-700">
              Clear
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
          <button
            onClick={() => updateSelectedCategories([])}
            className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left text-sm transition ${selectedCategories.length === 0 ? 'border-cobalt-400 bg-cobalt-50 text-cobalt-700 shadow-sm' : 'border-ink-900/10 bg-white text-ink-900/70 hover:border-ink-900/20 hover:bg-ink-900/[0.03]'}`}
          >
            <span>All categories</span>
            {selectedCategories.length === 0 ? <FiCheck size={15} /> : <span className="h-2.5 w-2.5 rounded-full bg-current opacity-20" />}
          </button>
          {categories.map((cat) => {
            const active = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`group flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left text-sm transition ${active ? 'border-cobalt-400 bg-cobalt-50 text-cobalt-700 shadow-sm' : 'border-ink-900/10 bg-white text-ink-900/70 hover:border-ink-900/20 hover:bg-ink-900/[0.03]'}`}
              >
                <span className="min-w-0 flex-1 truncate">{cat}</span>
                {active ? (
                  <FiCheck size={15} className="shrink-0" />
                ) : (
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-current opacity-20 transition group-hover:opacity-30" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 rounded-3xl border border-ink-900/8 bg-white/90 p-4 shadow-sm backdrop-blur-xl">
        <div>
          <h3 className="text-sm font-semibold text-ink-900">Level</h3>
          <p className="text-xs text-ink-900/45">Choose one difficulty</p>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
          <button
            onClick={() => updateParam('level', '')}
            className={`rounded-2xl border px-3.5 py-2.5 text-left text-sm transition ${!level ? 'border-cobalt-400 bg-cobalt-50 font-semibold text-cobalt-700 shadow-sm' : 'border-ink-900/10 bg-white text-ink-900/70 hover:border-ink-900/20 hover:bg-ink-900/[0.03]'}`}
          >
            All levels
          </button>
          {LEVELS.map((l) => (
            <button
              key={l.value}
              onClick={() => updateParam('level', l.value)}
              className={`rounded-2xl border px-3.5 py-2.5 text-left text-sm transition ${level === l.value ? 'border-cobalt-400 bg-cobalt-50 font-semibold text-cobalt-700 shadow-sm' : 'border-ink-900/10 bg-white text-ink-900/70 hover:border-ink-900/20 hover:bg-ink-900/[0.03]'}`}
            >
              {l.label}
            </button>
          ))}
        </div>
        {activeFilterCount > 0 && (
          <button onClick={clearFilters} className="w-full rounded-2xl border border-ink-900/10 px-3.5 py-2.5 text-sm font-semibold text-ink-900/70 transition hover:bg-ink-900/[0.03]">
            Reset all filters
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="container-page py-6 sm:py-8 lg:py-10">
      <div className="mb-6 overflow-hidden rounded-[2rem] border border-white/70 bg-gradient-to-br from-ink-900 via-slate-900 to-cobalt-950 px-6 py-7 text-white shadow-2xl shadow-cobalt-950/10 sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-white/55">
        </div>
        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              {selectedCategories.length ? `${categorySummary} courses` : 'Explore courses'}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">
              Browse a curated catalog with fast search, multi-category filtering, and a layout that adapts cleanly from mobile to desktop.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/80">
                {loading ? 'Loading courses…' : `${result.total} course${result.total === 1 ? '' : 's'} available`}
              </span>
              {selectedCategories.slice(0, 3).map((cat) => (
                <span key={cat} className="rounded-full border border-cyan-300/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/80">
                  {cat}
                </span>
              ))}
              {level && (
                <span className="rounded-full border border-cyan-300/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/80">
                  {LEVELS.find((item) => item.value === level)?.label || level}
                </span>
              )}
            </div>
          </div>

          <div className="lg:justify-self-end w-full lg:w-[280px]">

            <div
              className="
              group
              relative
              overflow-hidden
              rounded-[2rem]
              border
              border-white/20
              bg-white/10
              p-5
              backdrop-blur-xl
              shadow-2xl
              transition-all
              duration-500
              hover:-translate-y-1
              "
            >

              {/* Animated Glow */}
              <div
                className="
                absolute
                -right-10
                -top-10
                h-32
                w-32
                rounded-full
                bg-cyan-400/20
                blur-3xl
                transition-all
                duration-700
                group-hover:bg-cyan-300/40
                "
              />

              <div className="relative z-10">

                <div className="mb-3 flex items-center justify-between">

                  <span className="text-xs uppercase tracking-[0.25em] text-white/50">
                    Discover
                  </span>

                  <span
                    className="
                    flex
                    h-8
                    w-8
                    items-center
                    justify-center
                    rounded-full
                    bg-white/10
                    text-cyan-300
                    animate-pulse
                    "
                  >
                    <FiSearch size={15}/>
                  </span>

                </div>


                <div
                  className="
                  flex
                  items-center
                  gap-3
                  rounded-2xl
                  border
                  border-white/20
                  bg-black/20
                  px-4
                  py-3
                  transition
                  duration-300
                  focus-within:border-cyan-300
                  "
                >

                  <FiSearch
                    className="text-white/60"
                    size={17}
                  />


                  <input
                    value={searchInput}
                    onChange={(e)=>setSearchInput(e.target.value)}
                    placeholder="Search courses..."
                    className="
                    w-full
                    bg-transparent
                    text-sm
                    text-white
                    outline-none
                    placeholder:text-white/40
                    "
                  />

                </div>


                <div className="mt-4 flex items-center gap-2">

                  <span className="
                  h-2
                  w-2
                  rounded-full
                  bg-emerald-400
                  animate-pulse
                  "/>

                  <p className="text-xs text-white/60">
                    Explore 100+ learning topics
                  </p>

                </div>


              </div>

            </div>

          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-3 rounded-[1.75rem] border border-white/70 bg-white/75 p-4 shadow-lg shadow-slate-900/5 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="flex flex-1 items-center gap-3 rounded-2xl border border-ink-900/10 bg-white px-4 py-3 shadow-sm">
            <FiSearch className="shrink-0 text-ink-900/40" size={16} />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search courses, topics, and keywords"
              className="w-full bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-900/35"
            />
          </div>
          {/* <button
            onClick={() => setMobileFiltersOpen(true)}
            className="flex shrink-0 items-center gap-1.5 rounded-2xl border border-ink-900/12 bg-white px-3.5 py-3 text-sm font-semibold text-ink-900/75 shadow-sm lg:hidden"
          >
            <FiFilter size={15} /> Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button> */}
          <button
              onClick={() => setFiltersOpen(true)}
              className="flex shrink-0 items-center gap-2 rounded-2xl border border-ink-900/12 bg-white px-4 py-3 text-sm font-semibold text-ink-900/75 shadow-sm"
            >
              <FiFilter size={16} />

              Filters

              {activeFilterCount > 0 && (
                <span className="rounded-full bg-cobalt-500 px-2 py-0.5 text-xs text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="min-w-[180px] rounded-2xl border border-ink-900/10 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-cobalt-500"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">{FiltersPanel}</aside> */}
        <div className="grid grid-cols-1 gap-8">

        {/* {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 flex items-end lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFiltersOpen(false)} />
            <div className="relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-[2rem] border border-white/60 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-ink-900/8 px-5 py-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink-900">Filters</h2>
                  <p className="text-xs text-ink-900/45">Select multiple categories at once</p>
                </div>
                <button onClick={() => setMobileFiltersOpen(false)}>
                  <FiX size={20} />
                </button>
              </div>
              <div className="overflow-y-auto p-5">{FiltersPanel}</div>
            </div>
          </div>
        )} */}

        {filtersOpen && (
          <div className="fixed inset-0 z-50">

            {/* Overlay */}
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setFiltersOpen(false)}
            />


            {/* Drawer */}
            <div
              className="
              absolute right-0 top-0 h-full w-full max-w-md
              overflow-y-auto
              bg-white
              shadow-2xl
              "
            >

              <div className="flex items-center justify-between border-b p-5">

                <div>
                  <h2 className="text-lg font-bold text-ink-900">
                    Course Filters
                  </h2>

                  <p className="text-sm text-ink-900/50">
                    Refine your learning
                  </p>
                </div>


                <button
                  onClick={() => setFiltersOpen(false)}
                  className="rounded-full p-2 hover:bg-gray-100"
                >
                  <FiX size={22}/>
                </button>

              </div>


              <div className="p-5">

                {FiltersPanel}


              </div>


            </div>

          </div>
        )}

        <div>
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <CourseCardSkeleton key={i} />
              ))}
            </div>
          ) : result.items.length === 0 ? (
            <EmptyState
              icon={FiFilter}
              title="No courses match those filters"
              description="Try a different category, level, or search term."
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.items.map((course) => (
                  <CourseCard
                    key={course._id}
                    course={course}
                    onToggleWishlist={toggleWishlist}
                    isWishlisted={wishlistIds.includes(course._id)}
                  />
                ))}
              </div>

              {result.pages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    onClick={() => goToPage(page - 1)}
                    aria-label="Previous page"
                    disabled={page <= 1}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-900/12 text-ink-900/60 disabled:opacity-30"
                  >
                    <FiChevronLeft size={16} />
                  </button>
                  {Array.from({ length: result.pages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => goToPage(i + 1)}
                      className={`h-9 w-9 rounded-lg text-sm font-semibold ${page === i + 1 ? 'bg-cobalt-500 text-white' : 'border border-ink-900/12 text-ink-900/60 hover:bg-ink-900/5'}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => goToPage(page + 1)}
                    aria-label="Next page"
                    disabled={page >= result.pages}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-900/12 text-ink-900/60 disabled:opacity-30"
                  >
                    <FiChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
