"use client";
import dynamic from "next/dynamic";
import { useExchangeBooks } from "./hooks/use-exchange-books";
import { BooksHeader } from "./components/books-header";
import { BooksKPIs } from "./components/books-kpis";
import { BooksFilterBar } from "./components/books-filter-bar";
import { BooksGrid } from "./components/books-grid";

export type { BookListingType, ExchangeBook } from "./types";

const DynamicExchangeRequestModal = dynamic(
  () => import("@/components/student/exchange/exchange-request-modal").then((mod) => mod.ExchangeRequestModal),
  { ssr: false }
);

import { AddBookModal } from "./components/add-book-modal";

export default function BookExchangePage() { return <MockBookExchangePage/>; }
function MockBookExchangePage() {
  const {
    books,
    filteredBooks,
    currentStudentName,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    conditionFilter,
    setConditionFilter,
    requestingBook,
    setRequestingBook,
    isAddBookModalOpen,
    setIsAddBookModalOpen,
    handleAddBookSubmit,
    mock,
    busy,
    requestBook,
  } = useExchangeBooks();

  return (
    <div className="space-y-6 animate-fade-in" dir="rtl">
      <BooksHeader onOpenAddModal={() => setIsAddBookModalOpen(true)} />

      <BooksKPIs books={books} />

      <BooksFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        conditionFilter={conditionFilter}
        onConditionFilterChange={setConditionFilter}
      />

      <BooksGrid
        books={filteredBooks}
        onRequestBook={requestBook}
        busy={busy}
      />

      {requestingBook && (
        <DynamicExchangeRequestModal
          isOpen={!!requestingBook}
          onClose={() => setRequestingBook(null)}
          item={{ title: requestingBook.title, category: "كتب ومراجع", ownerName: requestingBook.owner }}
          initialFullName={currentStudentName}
        />
      )}

      {isAddBookModalOpen && (
        <AddBookModal
          isOpen={isAddBookModalOpen}
          mock={mock}
          isSaving={busy}
          onClose={() => { if (!busy) setIsAddBookModalOpen(false); }}
          onSubmit={handleAddBookSubmit}
        />
      )}
    </div>
  );
}
