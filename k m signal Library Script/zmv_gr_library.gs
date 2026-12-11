include "zmv_common_library.gs"

// G, R signal.
// The signal lenses states are provided by the extensions (see ZmvExtesionFactory.CreateSet): UseMain, UseFrqs.
class ZmvGRLibrary isclass ZmvBaseLibrary
{
	//#region Debug ===================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryGR::"+method+":"+m_signal.GetName()+":"+s);
    }
    //#endregion
	//#region Extensions ==============================================================
	string GetSignalTypeId() { return "GR"; }
	//#endregion
};
