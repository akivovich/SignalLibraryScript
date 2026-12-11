include "zmv_common_library.gs"

// Y, G, R signal.
// The signal lenses states are provided by the extensions (see ZmvExtesionFactory.CreateSet): UseMain, UseFrqs.
class ZmvYGRLibrary isclass ZmvBaseLibrary
{
    //#region Print ========================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryYGR::"+method+":"+m_signal.GetName()+":"+s);
    }
    //#endregion
	//#region Extensions ===================================================================
	string GetSignalTypeId() { return "YGR"; }
	//#endregion
};
