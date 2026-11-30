"use client";
import dynamic from "next/dynamic";
import { useExchangeDevices } from "./hooks/use-exchange-devices";
import { DevicesHeader } from "./components/devices-header";
import { DevicesKPIs } from "./components/devices-kpis";
import { DevicesFilterBar } from "./components/devices-filter-bar";
import { DevicesGrid } from "./components/devices-grid";

export type { DeviceItem } from "./types";

const DynamicExchangeRequestModal = dynamic(
  () => import("@/components/student/exchange/exchange-request-modal").then((mod) => mod.ExchangeRequestModal),
  { ssr: false }
);

const DynamicAddDeviceModal = dynamic(
  () => import("./components/add-device-modal").then((mod) => mod.AddDeviceModal),
  { ssr: false }
);

export default function DeviceExchangePage() { return <MockDeviceExchangePage/>; }
function MockDeviceExchangePage() {
  const {
    devices,
    filteredDevices,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    typeFilter,
    setTypeFilter,
    requestingDevice,
    setRequestingDevice,
    isAddModalOpen,
    setIsAddModalOpen,
    newDeviceName,
    setNewDeviceName,
    newDeviceCategory,
    setNewDeviceCategory,
    newDeviceType,
    setNewDeviceType,
    newFeeText,
    setNewFeeText,
    contactPhone,
    setContactPhone,
    contactPhoneError,
    currentStudentName,
    handleAddDeviceSubmit,
    mock,
    busy,
    requestDevice,
  } = useExchangeDevices();

  return (
    <div className="space-y-6 animate-fade-in" dir="rtl">
      <DevicesHeader onOpenAddModal={() => setIsAddModalOpen(true)} />

      <DevicesKPIs devices={devices} />

      <DevicesFilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        categories={mock ? undefined : [...new Set(devices.map((device) => device.category))]}
      />

      <DevicesGrid
        filteredDevices={filteredDevices}
        onRequestDevice={requestDevice}
        busy={busy}
      />

      {requestingDevice && (
        <DynamicExchangeRequestModal
          isOpen={!!requestingDevice}
          onClose={() => setRequestingDevice(null)}
          item={{ title: requestingDevice.name, category: "أجهزة", ownerName: requestingDevice.owner }}
          initialFullName={currentStudentName}
        />
      )}

      {isAddModalOpen && (
        <DynamicAddDeviceModal
          isOpen={isAddModalOpen}
          onClose={() => { if (!busy) setIsAddModalOpen(false); }}
          newDeviceName={newDeviceName}
          setNewDeviceName={setNewDeviceName}
          newDeviceCategory={newDeviceCategory}
          setNewDeviceCategory={setNewDeviceCategory}
          newDeviceType={newDeviceType}
          setNewDeviceType={setNewDeviceType}
          newFeeText={newFeeText}
          setNewFeeText={setNewFeeText}
          contactPhone={contactPhone}
          setContactPhone={setContactPhone}
          contactPhoneError={contactPhoneError}
          mock={mock}
          isSaving={busy}
          onSubmit={handleAddDeviceSubmit}
        />
      )}
    </div>
  );
}
